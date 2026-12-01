/**
 * Sincroniza as partidas de Valorant (Deathmatch e Competitivo) pela API não oficial da HenrikDev.
 *
 * Cada pessoa usa a PRÓPRIA chave, tirada em https://api.henrikdev.xyz/dashboard/. A chave, o Riot ID e
 * a região ficam só neste navegador (localStorage): não vão para o backup JSON, nem para servidor
 * nenhum além da própria HenrikDev, que o navegador chama direto.
 *
 * Não endossado pela Riot Games. Dados fornecidos pela HenrikDev (github.com/Henrik-3/unofficial-valorant-api).
 */

import { alterar, hojeISO, novoId, type Partida } from "./store";

const API = "https://api.henrikdev.xyz/valorant";
const CHAVE_CONFIG = "valkaim-henrikdev";
export const REGIOES = ["br", "na", "latam", "eu", "ap", "kr"] as const;
export type Regiao = (typeof REGIOES)[number];

export interface ConfigHenrik {
  nome: string;
  tag: string;
  regiao: Regiao;
  chave: string;
  /** Sincronizar sozinho ao abrir o site. */
  automatico: boolean;
  puuid?: string | null;
  ultima?: string | null;
}

export function configHenrik(): ConfigHenrik | null {
  try {
    const s = localStorage.getItem(CHAVE_CONFIG);
    return s ? (JSON.parse(s) as ConfigHenrik) : null;
  } catch {
    return null;
  }
}

export function salvarConfigHenrik(c: ConfigHenrik | null) {
  try {
    if (c) localStorage.setItem(CHAVE_CONFIG, JSON.stringify(c));
    else localStorage.removeItem(CHAVE_CONFIG);
  } catch {
    throw new Error("Este navegador não deixou guardar a configuração (modo anônimo?).");
  }
}

class ErroHenrik extends Error {
  status: number;
  constructor(status: number, msg: string) {
    super(msg);
    this.status = status;
  }
}

type Json = Record<string, unknown>;

async function chamar(caminho: string, chave: string): Promise<Json> {
  let r: Response;
  try {
    r = await fetch(`${API}${caminho}`, { headers: { Authorization: chave.trim(), Accept: "application/json" } });
  } catch {
    throw new ErroHenrik(0, "Não consegui falar com a HenrikDev. Confira a internet e tente de novo.");
  }
  let corpo: Json = {};
  try {
    corpo = (await r.json()) as Json;
  } catch {
    /* corpo vazio */
  }
  if (r.ok) return corpo;
  const erros = corpo.errors as { message?: string }[] | undefined;
  const detalhe = erros?.[0]?.message ?? (corpo.message as string | undefined) ?? r.statusText;
  if (r.status === 401 || r.status === 403) throw new ErroHenrik(r.status, "Chave da HenrikDev inválida ou sem permissão.");
  if (r.status === 404) throw new ErroHenrik(r.status, "Riot ID não encontrado. Confira nome e tag.");
  if (r.status === 429) throw new ErroHenrik(r.status, "Limite de chamadas da HenrikDev atingido. Tente de novo em um minuto.");
  if (r.status >= 500) throw new ErroHenrik(r.status, "A HenrikDev ou a Riot estão instáveis agora. Tente mais tarde.");
  throw new ErroHenrik(r.status, `Erro da HenrikDev (${r.status}): ${detalhe}`);
}

/** Partida lida da API, já no formato do site (sem id). */
export type PartidaApi = Omit<Partida, "id"> & { match_id: string };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

function tipoDoModo(modo: string): "DM" | "Comp" | null {
  const m = modo.toLowerCase();
  if (m.includes("deathmatch")) return "DM";
  if (m.includes("competitive")) return "Comp";
  return null;
}

function dataDe(v: unknown): string {
  if (typeof v === "number" || /^\d+$/.test(str(v))) {
    let t = Number(v);
    if (t < 100_000_000_000) t *= 1000;
    return hojeISO(new Date(t));
  }
  const d = new Date(str(v));
  return hojeISO(Number.isNaN(d.getTime()) ? new Date() : d);
}

/** Lê uma partida da v3 ou da v4 e devolve só o que o site guarda. */
export function lerPartida(m: Json, nome: string, tag: string, puuid?: string | null): PartidaApi | null {
  const meta = (m.metadata ?? {}) as Json;
  const match_id = str(meta.matchid ?? meta.match_id);
  if (!match_id) return null;
  const queue = meta.queue as Json | string | undefined;
  const modo = str(meta.mode ?? meta.mode_id ?? (typeof queue === "object" ? (queue?.id ?? queue?.name) : queue));
  const tipo = tipoDoModo(modo);
  if (!tipo) return null;

  const jogadores = (Array.isArray(m.players) ? m.players : ((m.players as Json | undefined)?.all_players ?? [])) as Json[];
  const eu = jogadores.find(
    (p) =>
      (puuid && str(p.puuid) === puuid) ||
      (str(p.name).toLowerCase() === nome.toLowerCase() && str(p.tag).toLowerCase() === tag.toLowerCase()),
  );
  if (!eu) return null;

  const s = (eu.stats ?? {}) as Json;
  const k = n(s.kills);
  const tiros = n(s.headshots) + n(s.bodyshots) + n(s.legshots);
  const mapa = meta.map as Json | string | undefined;
  const agente = eu.agent as Json | undefined;

  let placar = `${k} Kills`;
  if (tipo === "Comp") {
    const meuTime = str(eu.team ?? eu.team_id).toLowerCase();
    let meus = 0;
    let deles = 0;
    if (Array.isArray(m.teams)) {
      for (const t of m.teams as Json[]) {
        const ganhos = n((t.rounds as Json | undefined)?.won ?? t.rounds_won);
        if (str(t.team_id ?? t.name).toLowerCase() === meuTime) meus = ganhos;
        else deles = ganhos;
      }
    } else if (m.teams && typeof m.teams === "object") {
      const ts = m.teams as Record<string, Json>;
      meus = n(ts[meuTime]?.rounds_won);
      deles = n(ts[meuTime === "red" ? "blue" : "red"]?.rounds_won);
    }
    placar = `${meus} : ${deles}`;
  }

  return {
    match_id,
    date: dataDe(meta.game_start ?? meta.started_at ?? meta.game_start_patched),
    match_type: tipo,
    map: str(typeof mapa === "object" ? mapa?.name : mapa) || "Desconhecido",
    kda: `${k}/${n(s.deaths)}/${n(s.assists)}`,
    hs_percent: tiros > 0 ? Math.round((n(s.headshots) / tiros) * 1000) / 10 : 0,
    agent: str(agente?.name ?? eu.character) || "Desconhecido",
    score: placar,
  };
}

export interface ResultadoHenrik {
  novas: number;
  completadas: number;
  repetidas: number;
}

/**
 * Junta as partidas da API com as do site:
 *  - mesma partida (match_id) não entra de novo;
 *  - partida igual vinda do app antigo (mesmo dia, tipo, mapa, KDA e agente) só ganha o match_id;
 *  - partida lançada à mão no "+1" daquele dia e tipo (sem mapa) é completada com os dados, em vez de duplicar.
 */
export function juntarPartidas(lidas: PartidaApi[]): ResultadoHenrik {
  return alterar((d) => {
    const r: ResultadoHenrik = { novas: 0, completadas: 0, repetidas: 0 };
    const ids = new Set(d.partidas.map((p) => p.match_id).filter(Boolean));
    const assinatura = (p: Omit<Partida, "id">) => [p.date, p.match_type, p.map, p.kda, p.agent].join("|");
    // Da mais antiga para a mais nova, para o "+1" do dia ser completado na ordem em que foi jogado
    for (const p of [...lidas].sort((a, b) => a.date.localeCompare(b.date))) {
      if (ids.has(p.match_id)) {
        r.repetidas++;
        continue;
      }
      ids.add(p.match_id);
      const igual = d.partidas.find((x) => !x.match_id && x.map && assinatura(x) === assinatura(p));
      if (igual) {
        igual.match_id = p.match_id;
        r.repetidas++;
        continue;
      }
      const manual = d.partidas
        .filter((x) => !x.match_id && !x.map && x.date === p.date && x.match_type.toLowerCase() === p.match_type.toLowerCase())
        .sort((a, b) => a.id - b.id)[0];
      if (manual) {
        Object.assign(manual, p);
        r.completadas++;
        continue;
      }
      d.partidas.push({ id: novoId(), ...p });
      r.novas++;
    }
    return r;
  });
}

/** Confere a chave e o Riot ID e devolve o puuid e a região da conta. */
export async function testarConta(c: Pick<ConfigHenrik, "nome" | "tag" | "chave">) {
  const j = await chamar(`/v1/account/${encodeURIComponent(c.nome.trim())}/${encodeURIComponent(c.tag.trim())}`, c.chave);
  const dados = (j.data ?? {}) as Json;
  return { puuid: str(dados.puuid) || null, regiao: (str(dados.region).toLowerCase() || null) as Regiao | null };
}

export async function sincronizarHenrik(c: ConfigHenrik = configHenrik()!): Promise<ResultadoHenrik> {
  if (!c?.chave || !c.nome || !c.tag) throw new Error("Preencha o Riot ID e a chave da HenrikDev.");
  const nome = encodeURIComponent(c.nome.trim());
  const tag = encodeURIComponent(c.tag.trim());
  let brutas: Json[] = [];
  try {
    const j = await chamar(`/v3/matches/${c.regiao}/${nome}/${tag}?size=10`, c.chave);
    brutas = (j.data as Json[]) ?? [];
  } catch (e) {
    // Chave errada ou limite não melhoram na v4; o resto tenta a v4
    if (e instanceof ErroHenrik && [401, 403, 429].includes(e.status)) throw e;
  }
  if (!brutas.length) {
    const caminho = c.puuid ? `/v4/by-puuid/matches/${c.regiao}/pc/${c.puuid}?size=10` : `/v4/matches/${c.regiao}/pc/${nome}/${tag}?size=10`;
    brutas = ((await chamar(caminho, c.chave)).data as Json[]) ?? [];
  }
  const lidas = brutas.map((m) => lerPartida(m, c.nome.trim(), c.tag.trim(), c.puuid)).filter((p): p is PartidaApi => !!p);
  const r = juntarPartidas(lidas);
  salvarConfigHenrik({ ...c, ultima: new Date().toISOString() });
  return r;
}

/** Para a sincronização automática: no máximo a cada 15 minutos, para respeitar o limite da chave. */
export async function sincronizarHenrikSeConfigurado(): Promise<number | null> {
  const c = configHenrik();
  if (!c?.automatico || !c.chave) return null;
  if (c.ultima && Date.now() - new Date(c.ultima).getTime() < 15 * 60 * 1000) return null;
  const r = await sincronizarHenrik(c);
  return r.novas + r.completadas;
}
