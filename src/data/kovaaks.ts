/**
 * Importa as runs do KovaaK's direto da pasta `stats` (arquivos "Cenário - AAAA.MM.DD-HH.MM.SS Stats.csv").
 * No Chrome/Edge a pessoa escolhe a pasta uma vez e o app relembra; nos outros navegadores ela
 * seleciona os arquivos. Nada sai do computador.
 */

import { alterar, getDados, gravarAgora, novoId, type KovaaksRun } from "./store";

/**
 * Versão do leitor. Runs gravadas com versão menor são relidas uma vez para ganhar os detalhes.
 * 3: duração pelo Challenge Start (a versão 2 usava o Fight Time, que é só o tempo em combate).
 */
export const LEITURA_ATUAL = 3;

export interface RunLida {
  date: string;
  scenario_name: string;
  score: number;
  play_time_minutes: number;
  arquivo: string;
  duracao_s: number | null;
  kills: number | null;
  tiros: number | null;
  acertos: number | null;
  dano_feito: number | null;
  dano_possivel: number | null;
  sens_escala: string | null;
  sens: number | null;
  fov: number | null;
  dpi: number | null;
  hash: string | null;
  leitura: number;
}

/**
 * Duração real da run em segundos. O "Fight Time" do KovaaK's não serve: é só o tempo em combate
 * (num 1wall6targets de 60 s ele marca 7,5 s). A conta certa é o horário do arquivo (fim da run)
 * menos o "Challenge Start", descontando as pausas. Passa da meia-noite sem problema.
 */
export function duracaoDaRun(nome: string, inicio: string | undefined, pausas: number | null): number | null {
  const fim = nome.match(/-(\d{2})\.(\d{2})\.(\d{2}) Stats\.csv$/i);
  const ini = inicio?.match(/^(\d{1,2}):(\d{2}):(\d{2}(?:\.\d+)?)/);
  if (!fim || !ini) return null;
  const seg = (h: string, m: string, s: string) => Number(h) * 3600 + Number(m) * 60 + Number(s);
  let d = (seg(fim[1], fim[2], fim[3]) - seg(ini[1], ini[2], ini[3]) + 86400) % 86400;
  if (pausas && pausas > 0) d -= pausas;
  // O nome do arquivo não tem milissegundos; fora de 5 s a 30 min, algo deu errado
  if (!(d >= 5 && d <= 1800)) return null;
  return Math.round(d * 10) / 10;
}

/** O KovaaK's às vezes grava o arquivo em UTF-16; os outros são UTF-8. */
export async function textoDoArquivo(f: File): Promise<string> {
  const b = new Uint8Array(await f.arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
  return new TextDecoder("utf-8").decode(b).replace(/^\uFEFF/, "");
}

/** Data a partir do nome do arquivo (o KovaaK's grava no horário local do PC). */
export function dataDoNome(nome: string): string | null {
  const m = nome.match(/ - (\d{4})\.(\d{2})\.(\d{2})-\d{2}\.\d{2}\.\d{2} Stats\.csv$/i);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function numero(v: string | undefined): number | null {
  if (v === undefined) return null;
  const n = parseFloat(v.trim());
  return Number.isFinite(n) ? n : null;
}

/** Separa uma linha de CSV respeitando aspas. */
function celulas(linha: string): string[] {
  const out: string[] = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === '"') {
      if (aspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else aspas = !aspas;
    } else if (c === "," && !aspas) {
      out.push(atual);
      atual = "";
    } else atual += c;
  }
  out.push(atual);
  return out.map((x) => x.trim());
}

/**
 * Lê um "... Stats.csv" do KovaaK's. O arquivo tem três blocos: as kills (uma linha por alvo),
 * a tabela por arma ("Weapon,Shots,Hits,Damage Done,Damage Possible,...") e o resumo em pares
 * "Chave:,valor" (Kills, Challenge Start, Score, Scenario, Hash, Sens Scale, FOV...). O leitor é
 * tolerante: o que não encontrar fica null, e a run vale do mesmo jeito se tiver cenário e score.
 */
export function lerCSV(nome: string, texto: string): RunLida | null {
  const resumo = new Map<string, string>();
  let tiros: number | null = null;
  let acertos: number | null = null;
  let danoFeito: number | null = null;
  let danoPossivel: number | null = null;
  let linhasKill = 0;
  let bloco: "nada" | "kills" | "armas" = "nada";
  let colArma: Record<string, number> = {};

  for (const bruta of texto.split(/\r?\n/)) {
    const linha = bruta.trim();
    if (!linha) {
      bloco = "nada";
      continue;
    }
    const c = celulas(linha);
    const primeira = c[0].toLowerCase();

    if (primeira === "kill #") {
      bloco = "kills";
      continue;
    }
    if (primeira === "weapon" && c.some((x) => x.toLowerCase() === "shots")) {
      bloco = "armas";
      colArma = {};
      c.forEach((x, i) => {
        if (x) colArma[x.toLowerCase()] = i;
      });
      continue;
    }
    if (primeira.endsWith(":")) {
      // Resumo: "Score:,812.5" (formato novo) ou "Score: 812.5" (antigo, sem vírgula)
      bloco = "nada";
      resumo.set(primeira.slice(0, -1).trim(), (c[1] ?? "").trim());
      continue;
    }
    if (!linha.includes(",") && linha.includes(":")) {
      const i = linha.indexOf(":");
      resumo.set(linha.slice(0, i).trim().toLowerCase(), linha.slice(i + 1).trim());
      continue;
    }
    if (bloco === "kills") {
      if (/^\d+$/.test(c[0])) linhasKill++;
    } else if (bloco === "armas") {
      const soma = (atual: number | null, col: string) => {
        const i = colArma[col];
        const v = i === undefined ? null : numero(c[i]);
        return v === null ? atual : (atual ?? 0) + v;
      };
      tiros = soma(tiros, "shots");
      acertos = soma(acertos, "hits");
      danoFeito = soma(danoFeito, "damage done");
      danoPossivel = soma(danoPossivel, "damage possible");
    }
  }

  let cenario = resumo.get("scenario") ?? "";
  if (!cenario) {
    // Sem a linha "Scenario:", usa o começo do nome do arquivo
    const m = nome.match(/^(.*) - \d{4}\.\d{2}\.\d{2}-/);
    if (m) cenario = m[1].trim();
  }
  const score = numero(resumo.get("score")) ?? 0;
  const date = dataDoNome(nome);
  if (!cenario || !date || !(score > 0)) return null;

  const duracao_s = duracaoDaRun(nome, resumo.get("challenge start"), numero(resumo.get("pause duration")));
  const kills = numero(resumo.get("kills")) ?? (linhasKill > 0 ? linhasKill : null);
  // Sem tabela por arma, usa o resumo (Hit Count + Miss Count)
  const hitCount = numero(resumo.get("hit count"));
  const missCount = numero(resumo.get("miss count"));
  if (tiros === null && hitCount !== null && missCount !== null) tiros = hitCount + missCount;
  if (acertos === null && hitCount !== null) acertos = hitCount;
  return {
    date,
    scenario_name: cenario,
    score,
    play_time_minutes: duracao_s ? Math.round((duracao_s / 60) * 100) / 100 : 1,
    arquivo: nome,
    duracao_s,
    kills,
    tiros,
    acertos,
    dano_feito: danoFeito,
    dano_possivel: danoPossivel,
    sens_escala: resumo.get("sens scale") || null,
    sens: numero(resumo.get("horiz sens")),
    fov: numero(resumo.get("fov")),
    dpi: numero(resumo.get("dpi")),
    hash: resumo.get("hash") || null,
    leitura: LEITURA_ATUAL,
  };
}

export interface ResultadoImportacao {
  lidos: number;
  novos: number;
  repetidos: number;
  invalidos: number;
  /** Runs que já existiam e ganharam duração e detalhes nesta leitura. */
  atualizados: number;
  recordes: { scenario_name: string; score: number }[];
}

/** Arquivos que já foram lidos por completo e não precisam ser abertos de novo. */
function arquivosCompletos(): Set<string> {
  return new Set(
    getDados()
      .kovaaks.filter((k) => k.arquivo && (k.leitura ?? 1) >= LEITURA_ATUAL)
      .map((k) => k.arquivo as string),
  );
}

export function gravarRuns(runs: RunLida[], totalArquivos = runs.length): ResultadoImportacao {
  return alterar((d) => {
    const porArquivo = new Map<string, KovaaksRun>();
    for (const k of d.kovaaks) if (k.arquivo) porArquivo.set(k.arquivo, k);
    const porChave = new Set(d.kovaaks.map((k) => `${k.scenario_name}|${k.date}|${k.score}`));
    const melhor = new Map<string, number>();
    for (const k of d.kovaaks) melhor.set(k.scenario_name, Math.max(melhor.get(k.scenario_name) ?? 0, k.score));

    let novos = 0;
    let repetidos = 0;
    let atualizados = 0;
    const recordes = new Map<string, number>();
    for (const r of runs) {
      const existente = porArquivo.get(r.arquivo);
      if (existente) {
        if ((existente.leitura ?? 1) < LEITURA_ATUAL) {
          // Run antiga (1 min fixo): completa com o que o arquivo tem, mantendo id e data
          const { arquivo: _a, date: _d, ...detalhes } = r;
          Object.assign(existente, detalhes);
          atualizados++;
        } else repetidos++;
        continue;
      }
      const chave = `${r.scenario_name}|${r.date}|${r.score}`;
      if (porChave.has(chave)) {
        repetidos++;
        continue;
      }
      porChave.add(chave);
      const anterior = melhor.get(r.scenario_name);
      if (anterior === undefined || r.score > anterior) {
        recordes.set(r.scenario_name, Math.max(recordes.get(r.scenario_name) ?? 0, r.score));
        melhor.set(r.scenario_name, r.score);
      }
      const run: KovaaksRun = { id: novoId(), ...r };
      d.kovaaks.push(run);
      porArquivo.set(r.arquivo, run);
      novos++;
    }
    return {
      lidos: totalArquivos,
      novos,
      repetidos,
      invalidos: totalArquivos - runs.length,
      atualizados,
      recordes: [...recordes].map(([scenario_name, score]) => ({ scenario_name, score })),
    };
  });
}

export async function importarArquivos(arquivos: File[]): Promise<ResultadoImportacao> {
  const csvs = arquivos.filter((f) => /stats\.csv$/i.test(f.name));
  const jaTem = arquivosCompletos();
  const runs: RunLida[] = [];
  let repetidosRapidos = 0;
  for (const f of csvs) {
    if (jaTem.has(f.name)) {
      repetidosRapidos++;
      continue;
    }
    const r = lerCSV(f.name, await textoDoArquivo(f));
    if (r) runs.push(r);
  }
  const res = gravarRuns(runs, csvs.length - repetidosRapidos);
  res.lidos = csvs.length;
  res.repetidos += repetidosRapidos;
  await gravarAgora();
  return res;
}

/* ─── Pasta lembrada (Chrome/Edge) ───────────────────── */

export interface EntradaPasta {
  kind: string;
  name: string;
  getFile(): Promise<File>;
}

export interface DirHandle {
  name: string;
  values(): AsyncIterable<EntradaPasta>;
  queryPermission?(o: { mode: "read" }): Promise<PermissionState>;
  requestPermission?(o: { mode: "read" }): Promise<PermissionState>;
}

export function suportaPasta(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

async function abrirDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("valkaim", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Guarda (ou apaga, com null) uma pasta escolhida, para lembrar entre visitas. */
export async function guardarHandle(chave: string, h: DirHandle | null) {
  const db = await abrirDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    if (h) tx.objectStore("kv").put(h, chave);
    else tx.objectStore("kv").delete(chave);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function lerHandle(chave: string): Promise<DirHandle | null> {
  try {
    const db = await abrirDB();
    return await new Promise((resolve) => {
      const req = db.transaction("kv", "readonly").objectStore("kv").get(chave);
      req.onsuccess = () => resolve((req.result as DirHandle) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

const guardarPasta = (h: DirHandle | null) => guardarHandle("pasta-kovaaks", h);

export async function pastaLembrada(): Promise<DirHandle | null> {
  return lerHandle("pasta-kovaaks");
}

/** true se o navegador já deixa ler a pasta sem perguntar (ex.: "permitir sempre" no Chrome). */
export async function permissaoJaDada(h: DirHandle): Promise<boolean> {
  try {
    return !h.queryPermission || (await h.queryPermission({ mode: "read" })) === "granted";
  } catch {
    return false;
  }
}

export async function escolherPasta(): Promise<DirHandle> {
  const picker = (window as unknown as { showDirectoryPicker: (o?: unknown) => Promise<DirHandle> }).showDirectoryPicker;
  const h = await picker({ id: "kovaaks-stats", mode: "read" });
  await guardarPasta(h);
  return h;
}

export async function esquecerPasta() {
  await guardarPasta(null);
}

/** Lê a pasta lembrada (pede permissão de novo se o navegador exigir). */
export async function sincronizarPasta(h: DirHandle): Promise<ResultadoImportacao> {
  if (h.queryPermission && (await h.queryPermission({ mode: "read" })) !== "granted") {
    const p = await h.requestPermission?.({ mode: "read" });
    if (p !== "granted") throw new Error("Sem permissão para ler a pasta do KovaaK's.");
  }
  const arquivos: File[] = [];
  const jaTem = arquivosCompletos();
  let total = 0;
  for await (const entrada of h.values()) {
    if (entrada.kind !== "file" || !/stats\.csv$/i.test(entrada.name)) continue;
    total++;
    if (jaTem.has(entrada.name)) continue;
    arquivos.push(await entrada.getFile());
  }
  const res = await importarArquivos(arquivos);
  res.lidos = total;
  res.repetidos += total - arquivos.length;
  return res;
}
