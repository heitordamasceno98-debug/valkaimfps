/**
 * Importa as runs do Aimbeast lendo a pasta `Trainer` do jogo
 * (Steam → Aimbeast → Gerenciar → Ver arquivos locais → Aimbeast\Trainer):
 * - `Statistics/{Normal,Ranked,Custom}/<cenário>.json`: listas Date/Score/Accuracy de cada run;
 * - `Training Data/training_data_<ano>.json`: tempo jogado por dia e cenário.
 * Os arquivos vêm em UTF-16. No Chrome/Edge a pasta é lembrada; em qualquer navegador dá para
 * selecionar a pasta pelo seletor de arquivos. Nada sai do computador.
 */

import { alterar, gravarAgora, novoId, type AimbeastRun } from "./store";
import { guardarHandle, lerHandle, type DirHandle, type EntradaPasta } from "./kovaaks";

export interface ResultadoAimbeast {
  lidos: number;
  novos: number;
  repetidos: number;
  recordes: { scenario_name: string; score: number }[];
}

/** Arquivo com o caminho relativo à pasta escolhida (ex.: "Statistics/Ranked/X.json"). */
interface ArquivoComCaminho {
  caminho: string;
  arquivo: File;
}

interface Estatisticas {
  Date?: string[];
  Score?: number[];
  Accuracy?: number[];
}

type TempoPorDia = Record<string, Record<string, { "Total Time"?: number }>>;

const CHAVE_PASTA = "pasta-aimbeast";
const PASTAS_UTEIS = new Set(["aimbeast", "trainer", "statistics", "normal", "ranked", "custom", "training data"]);

/** Os arquivos do Aimbeast são UTF-16 com BOM; aceita UTF-8 também. */
export async function lerTexto(arquivo: File): Promise<string> {
  const b = new Uint8Array(await arquivo.arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
  return new TextDecoder("utf-8").decode(b).replace(/^﻿/, "");
}

/**
 * As datas vêm como "25/11/2026" ou "11/25/2026", conforme o idioma do Windows.
 * Decide a ordem olhando todas as datas: se algum primeiro número passa de 12 é dia/mês,
 * se algum segundo passa de 12 é mês/dia; sem pista, usa o idioma do navegador.
 */
export function ordemDasDatas(datas: string[]): "DM" | "MD" {
  for (const d of datas) {
    const [a, b] = d.split("/").map(Number);
    if (a > 12) return "DM";
    if (b > 12) return "MD";
  }
  const lang = typeof navigator !== "undefined" ? navigator.language : "pt-BR";
  return /^en-US/i.test(lang) ? "MD" : "DM";
}

export function dataISO(d: string, ordem: "DM" | "MD"): string | null {
  const m = d.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [dia, mes] = ordem === "DM" ? [Number(m[1]), Number(m[2])] : [Number(m[2]), Number(m[1])];
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return `${m[3]}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function modoDoCaminho(caminho: string): string | null {
  const partes = caminho.split("/").map((p) => p.toLowerCase());
  const i = partes.indexOf("statistics");
  if (i < 0 || i + 2 !== partes.length - 1) return null;
  const modo = partes[i + 1];
  return modo === "ranked" ? "Ranked" : modo === "custom" ? "Custom" : modo === "normal" ? "Normal" : null;
}

/** Lê os arquivos da pasta Trainer e devolve as runs (com o tempo de cada uma, quando houver). */
export async function lerArquivosAimbeast(arquivos: ArquivoComCaminho[]) {
  const stats: { modo: string; nome: string; dados: Estatisticas }[] = [];
  const tempos: TempoPorDia[] = [];
  for (const { caminho, arquivo } of arquivos) {
    if (!/\.json$/i.test(caminho)) continue;
    const modo = modoDoCaminho(caminho);
    const ehTempo = /(^|\/)training data\/training_data_\d{4}\.json$/i.test(caminho);
    if (!modo && !ehTempo) continue;
    let json: unknown;
    try {
      json = JSON.parse(await lerTexto(arquivo));
    } catch {
      continue;
    }
    if (ehTempo) tempos.push(json as TempoPorDia);
    else {
      let nome = arquivo.name.replace(/\.json$/i, "").trim();
      if (modo === "Ranked" && !/ - RANKED$/i.test(nome)) nome += " - RANKED";
      stats.push({ modo: modo!, nome, dados: json as Estatisticas });
    }
  }

  const todasDatas = [
    ...stats.flatMap((s) => s.dados.Date ?? []),
    ...tempos.flatMap((t) => Object.keys(t).filter((k) => k.includes("/"))),
  ];
  const ordem = ordemDasDatas(todasDatas);

  // Minutos jogados por "data|cenário"
  const minutosDia = new Map<string, number>();
  for (const t of tempos) {
    for (const [dia, cenarios] of Object.entries(t)) {
      const iso = dataISO(dia, ordem);
      if (!iso || !cenarios || typeof cenarios !== "object") continue;
      for (const [cenario, v] of Object.entries(cenarios)) {
        const seg = Number(v?.["Total Time"]) || 0;
        if (seg > 0) minutosDia.set(`${iso}|${cenario.toLowerCase()}`, seg / 60);
      }
    }
  }

  const runs: Omit<AimbeastRun, "id">[] = [];
  for (const { modo, nome, dados } of stats) {
    const datas = dados.Date ?? [];
    const scores = dados.Score ?? [];
    const accs = dados.Accuracy ?? [];
    const porDia = new Map<string, number>();
    const vistos = new Map<string, number>();
    const doArquivo: Omit<AimbeastRun, "id">[] = [];
    for (let i = 0; i < datas.length; i++) {
      const date = dataISO(String(datas[i]), ordem);
      const score = Number(scores[i]);
      if (!date || !Number.isFinite(score)) continue;
      // Mesma pontuação no mesmo dia: numera para cada run ter uma chave única e estável.
      const base = `${modo}|${nome}|${date}|${score}`;
      const n = (vistos.get(base) ?? 0) + 1;
      vistos.set(base, n);
      porDia.set(date, (porDia.get(date) ?? 0) + 1);
      const acc = Number(accs[i]);
      doArquivo.push({
        date,
        scenario_name: nome,
        score,
        accuracy: Number.isFinite(acc) ? Math.round(acc * 100) / 100 : null,
        play_time_minutes: 1,
        modo,
        chave: `${base}|${n}`,
      });
    }
    // Divide o tempo do dia entre as runs daquele cenário
    for (const r of doArquivo) {
      const total = minutosDia.get(`${r.date}|${nome.toLowerCase()}`);
      if (total) r.play_time_minutes = Math.round((total / (porDia.get(r.date) ?? 1)) * 100) / 100;
    }
    runs.push(...doArquivo);
  }
  return runs;
}

export function gravarRunsAimbeast(runs: Omit<AimbeastRun, "id">[]): ResultadoAimbeast {
  return alterar((d) => {
    const porChave = new Map(d.aimbeast.filter((a) => a.chave).map((a) => [a.chave!, a]));
    const melhor = new Map<string, number>();
    for (const a of d.aimbeast) melhor.set(a.scenario_name, Math.max(melhor.get(a.scenario_name) ?? -Infinity, a.score));

    let novos = 0;
    let repetidos = 0;
    const recordes = new Map<string, number>();
    for (const r of runs) {
      const existente = porChave.get(r.chave!);
      if (existente) {
        // O tempo do dia pode ter crescido desde a última leitura
        existente.play_time_minutes = r.play_time_minutes;
        repetidos++;
        continue;
      }
      const anterior = melhor.get(r.scenario_name);
      if (anterior === undefined || r.score > anterior) {
        recordes.set(r.scenario_name, Math.max(recordes.get(r.scenario_name) ?? -Infinity, r.score));
        melhor.set(r.scenario_name, r.score);
      }
      const run: AimbeastRun = { id: novoId(), ...r };
      d.aimbeast.push(run);
      porChave.set(run.chave!, run);
      novos++;
    }
    return {
      lidos: runs.length,
      novos,
      repetidos,
      recordes: [...recordes].map(([scenario_name, score]) => ({ scenario_name, score })),
    };
  });
}

/** Importa pelos arquivos vindos de um <input webkitdirectory> (funciona em qualquer navegador). */
export async function importarArquivosAimbeast(arquivos: File[]): Promise<ResultadoAimbeast> {
  const lista = arquivos.map((arquivo) => ({
    caminho: (arquivo as File & { webkitRelativePath?: string }).webkitRelativePath || arquivo.name,
    arquivo,
  }));
  const runs = await lerArquivosAimbeast(lista);
  if (runs.length === 0) {
    throw new Error("Não achei resultados do Aimbeast aí. Escolha a pasta Trainer (dentro de Aimbeast\\Aimbeast).");
  }
  const res = gravarRunsAimbeast(runs);
  await gravarAgora();
  return res;
}

/* ─── Pasta lembrada (Chrome/Edge) ───────────────────── */

async function listarPasta(pasta: DirHandle, prefixo = "", nivel = 0): Promise<ArquivoComCaminho[]> {
  const out: ArquivoComCaminho[] = [];
  for await (const e of pasta.values() as AsyncIterable<EntradaPasta>) {
    const caminho = prefixo ? `${prefixo}/${e.name}` : e.name;
    if (e.kind === "file" && /\.json$/i.test(e.name)) out.push({ caminho, arquivo: await e.getFile() });
    else if (e.kind === "directory" && nivel < 4 && PASTAS_UTEIS.has(e.name.toLowerCase())) {
      out.push(...(await listarPasta(e as unknown as DirHandle, caminho, nivel + 1)));
    }
  }
  return out;
}

export async function pastaAimbeastLembrada(): Promise<DirHandle | null> {
  return lerHandle(CHAVE_PASTA);
}

export async function escolherPastaAimbeast(): Promise<DirHandle> {
  const picker = (window as unknown as { showDirectoryPicker: (o?: unknown) => Promise<DirHandle> }).showDirectoryPicker;
  const h = await picker({ id: "aimbeast-trainer", mode: "read" });
  await guardarHandle(CHAVE_PASTA, h);
  return h;
}

export async function esquecerPastaAimbeast() {
  await guardarHandle(CHAVE_PASTA, null);
}

export async function sincronizarPastaAimbeast(h: DirHandle): Promise<ResultadoAimbeast> {
  if (h.queryPermission && (await h.queryPermission({ mode: "read" })) !== "granted") {
    const p = await h.requestPermission?.({ mode: "read" });
    if (p !== "granted") throw new Error("Sem permissão para ler a pasta do Aimbeast.");
  }
  const runs = await lerArquivosAimbeast(await listarPasta(h));
  if (runs.length === 0) {
    throw new Error("Não achei resultados do Aimbeast nessa pasta. Escolha a pasta Trainer (dentro de Aimbeast\\Aimbeast).");
  }
  const res = gravarRunsAimbeast(runs);
  await gravarAgora();
  return res;
}
