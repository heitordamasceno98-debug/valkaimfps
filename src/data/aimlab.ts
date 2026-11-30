/**
 * Importa as runs do Aim Lab lendo o banco local do jogo (`Klutch.bytes`, um SQLite) que fica em
 * `%USERPROFILE%\AppData\LocalLow\Statespace\aimlab_tb\Users\<id>\LocalDB`.
 * No Chrome/Edge a pessoa escolhe a pasta uma vez e o app relembra; em qualquer navegador ela pode
 * selecionar o arquivo direto. O SQLite é lido no navegador com o sql.js. Nada sai do computador.
 */

import { alterar, gravarAgora, novoId, type AimlabRun } from "./store";
import { guardarHandle, lerHandle, type DirHandle, type EntradaPasta } from "./kovaaks";

export interface ResultadoAimlab {
  lidos: number;
  novos: number;
  repetidos: number;
  recordes: { task_name: string; score: number }[];
}

interface RunAimlab {
  task_id: number;
  date: string;
  task_name: string;
  score: number;
  accuracy: number | null;
  play_time_minutes: number;
}

const CHAVE_PASTA = "pasta-aimlab";

const TAREFAS_PADRAO: Record<string, string> = {
  sixshot: "Sixshot",
  headshot: "Headshot",
  multishot: "Multishot",
  circleshot: "Circleshot",
  strafetrack: "Strafetrack",
  microshot: "Microshot",
  gridshot: "Gridshot",
  spidershot: "Spidershot",
  reflexshot: "Reflexshot",
  blinkshot: "Blinkshot",
  motionshot: "Motionshot",
  ninjashot: "Ninjashot",
  decisionshot: "Decisionshot",
  microflex: "Microflex",
  freetrack: "Free Track",
  strafeshot: "Strafe Shot",
  circletrack: "Circle Track",
  pentakill: "Pentakill",
  valorantascenttracking: "Valorant Ascent Tracking",
  valoranthavenentry: "Valorant Haven Entry",
  targetsofterror2020: "Targets of Terror",
};

/** Nome legível do cenário (tarefas nativas e padrão "CsLevel.Autor.Nome.HASH"). */
export function nomeDaTarefa(bruto: string): string {
  const padrao = TAREFAS_PADRAO[bruto.toLowerCase().trim()];
  if (padrao) return padrao;
  if (bruto.startsWith("CsLevel.")) {
    const partes = bruto.split(".");
    if (partes.length >= 3) {
      const nucleo = partes[2].trim();
      if (partes.length >= 4 && partes[partes.length - 1].length <= 8) return nucleo;
      return `${partes[1]} ${nucleo}`.trim();
    }
    return bruto.replace("CsLevel.", "");
  }
  return bruto;
}

/** O Aim Lab grava as datas em UTC ("2026-11-19 01:16:43"); converte para a data local. */
function dataLocal(utc: string | null): string | null {
  if (!utc) return null;
  const d = new Date(`${utc.slice(0, 19).replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function minutos(inicio: string | null, fim: string | null): number {
  if (!inicio || !fim) return 1;
  const a = Date.parse(`${inicio.slice(0, 19).replace(" ", "T")}Z`);
  const b = Date.parse(`${fim.slice(0, 19).replace(" ", "T")}Z`);
  const seg = (b - a) / 1000;
  return Number.isFinite(seg) && seg > 5 ? Math.round((seg / 60) * 100) / 100 : 1;
}

function precisao(performance: string | null): number | null {
  if (!performance) return null;
  try {
    const p = JSON.parse(performance) as { accTotal?: number; shotsTotal?: number; hitsTotal?: number };
    if (p.accTotal != null) return Math.round(Number(p.accTotal) * 100) / 100;
    if ((p.shotsTotal ?? 0) > 0 && p.hitsTotal != null) {
      return Math.round((Number(p.hitsTotal) / Number(p.shotsTotal)) * 10000) / 100;
    }
  } catch {
    /* performance em formato inesperado: ignora */
  }
  return null;
}

/** Lê o Klutch.bytes e devolve as runs com score. */
export async function lerBancoAimlab(bytes: Uint8Array): Promise<RunAimlab[]> {
  const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
    import("sql.js"),
    import("sql.js/dist/sql-wasm.wasm?url"),
  ]);
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  let db;
  try {
    db = new SQL.Database(bytes);
  } catch {
    throw new Error("Esse arquivo não parece ser o banco do Aim Lab (Klutch.bytes).");
  }
  try {
    let res;
    try {
      res = db.exec(
        "SELECT taskId, createDate, taskName, score, performance, startedAt, endedAt FROM TaskData WHERE score > 0 ORDER BY taskId",
      );
    } catch {
      throw new Error("Não achei a tabela de resultados (TaskData) nesse arquivo. É o Klutch.bytes do Aim Lab?");
    }
    const linhas = res[0]?.values ?? [];
    const runs: RunAimlab[] = [];
    for (const [taskId, createDate, taskName, score, performance, startedAt, endedAt] of linhas) {
      const date = dataLocal(createDate as string | null);
      if (!date) continue;
      runs.push({
        task_id: Number(taskId),
        date,
        task_name: nomeDaTarefa(String(taskName ?? "Desconhecido")),
        score: Number(score),
        accuracy: precisao(performance as string | null),
        play_time_minutes: minutos(startedAt as string | null, endedAt as string | null),
      });
    }
    return runs;
  } finally {
    db.close();
  }
}

export function gravarRunsAimlab(runs: RunAimlab[]): ResultadoAimlab {
  return alterar((d) => {
    const porTask = new Set(d.aimlab.map((a) => a.task_id).filter((x): x is number => x != null));
    // Runs antigas sem task_id (lançadas à mão ou de backups) só são comparadas por nome/data/score.
    const porChave = new Set(d.aimlab.filter((a) => a.task_id == null).map((a) => `${a.task_name}|${a.date}|${a.score}`));
    const melhor = new Map<string, number>();
    for (const a of d.aimlab) melhor.set(a.task_name, Math.max(melhor.get(a.task_name) ?? 0, a.score));

    let novos = 0;
    let repetidos = 0;
    const recordes = new Map<string, number>();
    for (const r of runs) {
      const chave = `${r.task_name}|${r.date}|${r.score}`;
      if (porTask.has(r.task_id) || porChave.has(chave)) {
        repetidos++;
        continue;
      }
      porTask.add(r.task_id);
      const anterior = melhor.get(r.task_name);
      if (anterior === undefined || r.score > anterior) {
        recordes.set(r.task_name, Math.max(recordes.get(r.task_name) ?? 0, r.score));
        melhor.set(r.task_name, r.score);
      }
      const run: AimlabRun = { id: novoId(), ...r };
      d.aimlab.push(run);
      novos++;
    }
    return {
      lidos: runs.length,
      novos,
      repetidos,
      recordes: [...recordes].map(([task_name, score]) => ({ task_name, score })),
    };
  });
}

/** Importa a partir do arquivo Klutch.bytes selecionado (funciona em qualquer navegador). */
export async function importarArquivoAimlab(arquivo: File): Promise<ResultadoAimlab> {
  const runs = await lerBancoAimlab(new Uint8Array(await arquivo.arrayBuffer()));
  const res = gravarRunsAimlab(runs);
  await gravarAgora();
  return res;
}

/* ─── Pasta lembrada (Chrome/Edge) ───────────────────── */

/** Procura o Klutch.bytes dentro da pasta escolhida (até 4 níveis). Se houver mais de um, usa o maior. */
async function acharBanco(pasta: DirHandle, nivel = 0): Promise<File | null> {
  let maior: File | null = null;
  for await (const e of pasta.values() as AsyncIterable<EntradaPasta>) {
    let f: File | null = null;
    if (e.kind === "file" && e.name.toLowerCase() === "klutch.bytes") f = await e.getFile();
    else if (e.kind === "directory" && nivel < 4) f = await acharBanco(e as unknown as DirHandle, nivel + 1);
    if (f && (!maior || f.size > maior.size)) maior = f;
  }
  return maior;
}

export async function pastaAimlabLembrada(): Promise<DirHandle | null> {
  return lerHandle(CHAVE_PASTA);
}

export async function escolherPastaAimlab(): Promise<DirHandle> {
  const picker = (window as unknown as { showDirectoryPicker: (o?: unknown) => Promise<DirHandle> }).showDirectoryPicker;
  const h = await picker({ id: "aimlab-tb", mode: "read" });
  await guardarHandle(CHAVE_PASTA, h);
  return h;
}

export async function esquecerPastaAimlab() {
  await guardarHandle(CHAVE_PASTA, null);
}

/** Lê a pasta lembrada (pede permissão de novo se o navegador exigir). */
export async function sincronizarPastaAimlab(h: DirHandle): Promise<ResultadoAimlab> {
  if (h.queryPermission && (await h.queryPermission({ mode: "read" })) !== "granted") {
    const p = await h.requestPermission?.({ mode: "read" });
    if (p !== "granted") throw new Error("Sem permissão para ler a pasta do Aim Lab.");
  }
  const arquivo = await acharBanco(h);
  if (!arquivo) {
    throw new Error("Não achei o Klutch.bytes nessa pasta. Escolha a pasta aimlab_tb (em AppData\\LocalLow\\Statespace).");
  }
  return importarArquivoAimlab(arquivo);
}
