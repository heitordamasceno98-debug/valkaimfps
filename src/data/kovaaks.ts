/**
 * Importa as runs do KovaaK's direto da pasta `stats` (arquivos "Cenário - AAAA.MM.DD-HH.MM.SS Stats.csv").
 * No Chrome/Edge a pessoa escolhe a pasta uma vez e o app relembra; nos outros navegadores ela
 * seleciona os arquivos. Nada sai do computador.
 */

import { alterar, getDados, gravarAgora, novoId, type KovaaksRun } from "./store";

export interface RunLida {
  date: string;
  scenario_name: string;
  score: number;
  play_time_minutes: number;
  arquivo: string;
}

/** Data a partir do nome do arquivo (o KovaaK's grava no horário local do PC). */
export function dataDoNome(nome: string): string | null {
  const m = nome.match(/ - (\d{4})\.(\d{2})\.(\d{2})-\d{2}\.\d{2}\.\d{2} Stats\.csv$/i);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function lerCSV(nome: string, texto: string): RunLida | null {
  let cenario = "";
  let score = 0;
  for (const bruta of texto.split(/\r?\n/)) {
    const linha = bruta.trim();
    const baixa = linha.toLowerCase();
    if (baixa.startsWith("scenario:")) {
      const partes = linha.includes(",") ? linha.split(",") : linha.split(":");
      if (partes.length > 1) cenario = partes[1].trim();
    } else if (baixa.startsWith("score:")) {
      const partes = linha.includes(",") ? linha.split(",") : linha.split(":");
      const v = parseFloat((partes[1] ?? "").trim());
      if (!Number.isNaN(v)) score = v;
    }
  }
  if (!cenario) {
    // Sem a linha "Scenario:", usa o começo do nome do arquivo
    const m = nome.match(/^(.*) - \d{4}\.\d{2}\.\d{2}-/);
    if (m) cenario = m[1].trim();
  }
  const date = dataDoNome(nome);
  if (!cenario || !date || !(score > 0)) return null;
  return { date, scenario_name: cenario, score, play_time_minutes: 1, arquivo: nome };
}

export interface ResultadoImportacao {
  lidos: number;
  novos: number;
  repetidos: number;
  invalidos: number;
  recordes: { scenario_name: string; score: number }[];
}

export function gravarRuns(runs: RunLida[], totalArquivos = runs.length): ResultadoImportacao {
  return alterar((d) => {
    const porArquivo = new Set(d.kovaaks.map((k) => k.arquivo).filter(Boolean));
    const porChave = new Set(d.kovaaks.map((k) => `${k.scenario_name}|${k.date}|${k.score}`));
    const melhor = new Map<string, number>();
    for (const k of d.kovaaks) melhor.set(k.scenario_name, Math.max(melhor.get(k.scenario_name) ?? 0, k.score));

    let novos = 0;
    let repetidos = 0;
    const recordes = new Map<string, number>();
    for (const r of runs) {
      const chave = `${r.scenario_name}|${r.date}|${r.score}`;
      if (porArquivo.has(r.arquivo) || porChave.has(chave)) {
        repetidos++;
        continue;
      }
      porArquivo.add(r.arquivo);
      porChave.add(chave);
      const anterior = melhor.get(r.scenario_name);
      if (anterior === undefined || r.score > anterior) {
        recordes.set(r.scenario_name, Math.max(recordes.get(r.scenario_name) ?? 0, r.score));
        melhor.set(r.scenario_name, r.score);
      }
      const run: KovaaksRun = { id: novoId(), ...r };
      d.kovaaks.push(run);
      novos++;
    }
    return {
      lidos: totalArquivos,
      novos,
      repetidos,
      invalidos: totalArquivos - runs.length,
      recordes: [...recordes].map(([scenario_name, score]) => ({ scenario_name, score })),
    };
  });
}

export async function importarArquivos(arquivos: File[]): Promise<ResultadoImportacao> {
  const csvs = arquivos.filter((f) => /stats\.csv$/i.test(f.name));
  const jaTem = new Set(getDados().kovaaks.map((k) => k.arquivo));
  const runs: RunLida[] = [];
  let repetidosRapidos = 0;
  for (const f of csvs) {
    if (jaTem.has(f.name)) {
      repetidosRapidos++;
      continue;
    }
    const r = lerCSV(f.name, await f.text());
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
  const jaTem = new Set(getDados().kovaaks.map((k) => k.arquivo));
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
