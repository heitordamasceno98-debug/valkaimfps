/**
 * Armazenamento local do ValkAim.
 *
 * Todos os dados ficam num único objeto (`ValkData`), que é exatamente o formato do arquivo
 * de backup (`valkaim-AAAA-MM-DD.json`). Ele é guardado no IndexedDB do navegador e, quando a
 * pessoa liga um arquivo de backup (Chrome/Edge), também é gravado nesse arquivo a cada mudança.
 * Nada é enviado para servidor nenhum, a não ser que a pessoa ligue a sincronização entre aparelhos
 * (ver nuvem.ts), que envia só uma cópia criptografada no próprio navegador.
 */

import { rotinaValida, type RotinaAlongamento } from "./alongamento";
import type { ClassificacaoManual } from "./taxonomia";

export const FORMATO = "valkaim";
export const VERSAO = 1;

export interface Metas {
  target_water_ml: number;
  target_aim_minutes: number;
  target_dms: number;
  target_comp_matches: number;
  target_vod_minutes: number;
  target_cardio_minutes: number;
  system_start_date: string;
  rpg_player_name: string;
  /** Objetivo da pessoa (antes "título"); aparece embaixo do nome no painel. */
  rpg_hunter_title: string;
  /** Se a pessoa faz o The Range (aquecimento no jogo); desligado, some do painel e da disciplina. */
  the_range_ativo: boolean;
  /** Se a pessoa acompanha treino físico (cardio + musculação); desligado, some do painel, da disciplina e do XP. */
  treino_fisico_ativo: boolean;
}

export interface DiaRegistro {
  date: string;
  warmup_done: boolean;
  stretching_done: boolean;
  water_ml: number;
  sleep_hours: number | null;
  energy_level: number | null;
  cardio_done: boolean;
  cardio_minutes: number;
  cardio_type: string;
  workout_done: boolean;
  workout_notes: string | null;
  aimlab_time_minutes: number;
  aimbeast_time_minutes: number;
  the_range_done: boolean;
  vod_review_minutes: number;
  vod_notes: string | null;
  wasted_time_minutes: number;
  wasted_time_notes: string | null;
}

export interface KovaaksRun {
  id: number;
  date: string;
  scenario_name: string;
  score: number;
  play_time_minutes: number;
  /** Nome do arquivo de stats de origem, usado para não importar a mesma run duas vezes. */
  arquivo?: string | null;
  /** Detalhes lidos do Stats.csv (ausentes em runs importadas antes da leitura completa). */
  duracao_s?: number | null;
  kills?: number | null;
  tiros?: number | null;
  acertos?: number | null;
  dano_feito?: number | null;
  dano_possivel?: number | null;
  sens_escala?: string | null;
  sens?: number | null;
  fov?: number | null;
  dpi?: number | null;
  hash?: string | null;
  /** Versão do leitor de Stats.csv que gerou a run (2 = leitura completa). */
  leitura?: number;
}

export interface AimlabRun {
  id: number;
  task_id?: number | null;
  date: string;
  task_name: string;
  score: number;
  accuracy?: number | null;
  play_time_minutes: number;
}

export interface AimbeastRun {
  id: number;
  date: string;
  scenario_name: string;
  score: number;
  accuracy?: number | null;
  play_time_minutes: number;
  /** "Normal", "Ranked" ou "Custom" (pasta de Statistics de onde veio). */
  modo?: string | null;
  /** Identifica a run na pasta Statistics, para não importar duas vezes. */
  chave?: string | null;
}

export interface Partida {
  id: number;
  date: string;
  match_type: string; // "DM" ou "Comp"
  map?: string;
  kda?: string;
  hs_percent?: number;
  agent?: string;
  score?: string | number;
  /** Id da partida na Riot, quando veio da sincronização com a HenrikDev. */
  match_id?: string;
}

export type StatusErroPartida = "Pendente" | "Em treino" | "Resolvido";
export type FrequenciaErroPartida = "1 vez" | "2–3 vezes" | "4+ vezes";

export interface RegistroErroPartida {
  chave: string;
  categoria: string;
  titulo: string;
  contexto: string;
  frequencia: FrequenciaErroPartida;
  prioridade: "Alta" | "Média" | "Baixa";
  acao: string;
  status: StatusErroPartida;
}

export interface RevisaoPartida {
  id: number;
  date: string;
  map: string;
  agent: string;
  result: "Vitória" | "Derrota" | "Empate" | "Não informado";
  rr: string;
  erros: RegistroErroPartida[];
  created_at: string;
}

export interface SessaoReacao {
  id: number;
  date: string;
  attempts_ms: number[];
  avg_ms: number;
  best_ms: number;
  false_starts: number;
  created_at: string;
}

export interface RegistroMentalidade {
  id: number;
  date: string;
  negative_thought: string;
  evidence_text: string | null;
  /** Print da prova, guardado como imagem embutida (data URL JPEG) para viajar junto no backup. */
  evidence_image_url: string | null;
  useful_thought: string;
  created_at: string;
  updated_at: string;
}

export interface ExercicioForca {
  exercise_name: string;
  order_index?: number;
  set1_weight_kg?: number | null;
  set1_reps?: number | null;
  set1_rpe?: number | null;
  set2_weight_kg?: number | null;
  set2_reps?: number | null;
  set2_rpe?: number | null;
  target_next_session?: string | null;
  notes?: string | null;
}

export interface TreinoForca {
  id: number;
  date: string;
  workout_type: string;
  notes?: string | null;
  exercises: ExercicioForca[];
  created_at: string;
  updated_at: string;
}

export interface CenarioAquecimento {
  id: number;
  scenario_name: string;
}

export interface ValoxExerciseResult {
  name: string;
  value: number;
  /** Result type: VALOX drill results are always points; time-only activities stay time. */
  unit: "pontuação" | "min" | "s";
  kind: "score" | "duration";
}

export interface ValoxRankedSummary {
  played: number;
  wins: number;
  rr: number | null;
  acs: number | null;
  kd: number | null;
  hs: number | null;
  reviewed: boolean;
  tired: boolean;
}

export interface ValoxTrainingSession {
  id: number;
  /** Original ValoTrack id, used to avoid importing the same session twice. */
  source_id?: string | null;
  /** Captured VALOX run IDs merged into this daily routine session. */
  source_ids?: string[];
  date: string;
  type: string;
  map?: string | null;
  location?: string | null;
  skill?: string | null;
  duration: number;
  energy: string;
  exercises: ValoxExerciseResult[];
  ranked: ValoxRankedSummary | null;
  error: string;
  focus: string;
  notes: string;
}

export interface ValkData {
  formato: typeof FORMATO;
  versao: number;
  exportado_em?: string;
  metas: Metas;
  diario: DiaRegistro[];
  kovaaks: KovaaksRun[];
  aimlab: AimlabRun[];
  aimbeast: AimbeastRun[];
  partidas: Partida[];
  erros_partida: RevisaoPartida[];
  reacao: SessaoReacao[];
  mentalidade: RegistroMentalidade[];
  treino_forca: TreinoForca[];
  aquecimento: CenarioAquecimento[];
  /** VALOX practice sessions imported from ValoTrack or entered directly in ValkAim. */
  valox_sessions: ValoxTrainingSession[];
  /** Categoria escolhida à mão por cenário (chave = nome em minúsculas). Sobrepõe a automática. */
  classificacao: Record<string, ClassificacaoManual>;
  /** Rotina de alongamento editada pela pessoa; null = sugestão padrão. */
  alongamento: RotinaAlongamento | null;
  /** Próximo id livre (ids são únicos no arquivo inteiro). */
  proximo_id: number;
}

export const CENARIOS_RAMP_PADRAO = [
  "VT BerryTS Valorant",
  "VT SmallFlicks Valorant",
  "VT MicroShot Valorant",
  "VT VarClick Valorant",
  "VT PeekShot Valorant",
  "VT AntiCentering Valorant",
  "VT ControlStrafes Valorant",
  "VT SiniClick Valorant",
  "VT Miniphase Valorant",
  "VT FloatingDots Valorant",
  "VT AngleShot Micro Valorant",
  "VT PulseShot Valorant",
];

export function hojeISO(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function metasPadrao(): Metas {
  return {
    target_water_ml: 3000,
    target_aim_minutes: 60,
    target_dms: 4,
    target_comp_matches: 3,
    target_vod_minutes: 30,
    target_cardio_minutes: 30,
    system_start_date: hojeISO(),
    rpg_player_name: "",
    rpg_hunter_title: "",
    the_range_ativo: true,
    treino_fisico_ativo: true,
  };
}

/** Dia sem nada registrado (todos os campos do diário com valor padrão). */
export function diaPadrao(date: string): DiaRegistro {
  return {
    date,
    warmup_done: false,
    stretching_done: false,
    water_ml: 0,
    sleep_hours: null,
    energy_level: null,
    cardio_done: false,
    cardio_minutes: 0,
    cardio_type: "Esteira",
    workout_done: false,
    workout_notes: null,
    aimlab_time_minutes: 0,
    aimbeast_time_minutes: 0,
    the_range_done: false,
    vod_review_minutes: 0,
    vod_notes: null,
    wasted_time_minutes: 0,
    wasted_time_notes: null,
  };
}

export function dadosVazios(): ValkData {
  const aquecimento = CENARIOS_RAMP_PADRAO.map((scenario_name, i) => ({ id: i + 1, scenario_name }));
  return {
    formato: FORMATO,
    versao: VERSAO,
    metas: metasPadrao(),
    diario: [],
    kovaaks: [],
    aimlab: [],
    aimbeast: [],
    partidas: [],
    erros_partida: [],
    reacao: [],
    mentalidade: [],
    treino_forca: [],
    aquecimento,
    valox_sessions: [],
    classificacao: {},
    alongamento: null,
    proximo_id: aquecimento.length + 1,
  };
}

/* ─── Estado em memória ─────────────────────────────── */

let dados: ValkData = dadosVazios();
const ouvintes = new Set<() => void>();

export function getDados(): ValkData {
  return dados;
}

export function novoId(): number {
  const id = dados.proximo_id;
  dados.proximo_id += 1;
  return id;
}

/** Aplica uma mudança e agenda a gravação (IndexedDB + arquivo ligado). */
export function alterar<T>(fn: (d: ValkData) => T): T {
  const r = fn(dados);
  agendarGravacao();
  ouvintes.forEach((f) => f());
  return r;
}

export function aoMudar(fn: () => void): () => void {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

/* ─── IndexedDB (uma chave só com o objeto inteiro) ───── */

const DB_NOME = "valkaim";
const DB_LOJA = "kv";

function abrirDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NOME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_LOJA);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(chave: string): Promise<T | undefined> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(DB_LOJA, "readonly").objectStore(DB_LOJA).get(chave);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(chave: string, valor: unknown): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_LOJA, "readwrite");
    tx.objectStore(DB_LOJA).put(valor, chave);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDel(chave: string): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_LOJA, "readwrite");
    tx.objectStore(DB_LOJA).delete(chave);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ─── Arquivo ligado (File System Access API, Chrome/Edge) ─ */

// Tipos mínimos: a API ainda não está no lib.dom de todos os TypeScript.
interface FileHandle {
  name: string;
  createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }>;
  queryPermission?(o: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(o: { mode: "readwrite" }): Promise<PermissionState>;
}

let arquivoLigado: FileHandle | null = null;
let arquivoPrecisaPermissao = false;
let ultimaGravacaoArquivo: string | null = null;
let erroArquivo: string | null = null;

export function suportaArquivoLigado(): boolean {
  return typeof window !== "undefined" && "showSaveFilePicker" in window;
}

export function estadoArquivo() {
  return {
    nome: arquivoLigado?.name ?? null,
    precisaPermissao: arquivoPrecisaPermissao,
    ultimaGravacao: ultimaGravacaoArquivo,
    erro: erroArquivo,
  };
}

export async function ligarArquivo(): Promise<void> {
  const picker = (window as unknown as {
    showSaveFilePicker: (o: unknown) => Promise<FileHandle>;
  }).showSaveFilePicker;
  const handle = await picker({
    suggestedName: "valkaim-dados.json",
    types: [{ description: "Dados do ValkAim", accept: { "application/json": [".json"] } }],
  });
  arquivoLigado = handle;
  arquivoPrecisaPermissao = false;
  await idbSet("arquivo", handle);
  await gravarArquivo();
  ouvintes.forEach((f) => f());
}

export async function desligarArquivo(): Promise<void> {
  arquivoLigado = null;
  arquivoPrecisaPermissao = false;
  ultimaGravacaoArquivo = null;
  await idbDel("arquivo");
  ouvintes.forEach((f) => f());
}

/** O navegador pede um clique para voltar a gravar no arquivo depois de reabrir a aba. */
export async function reautorizarArquivo(): Promise<void> {
  if (!arquivoLigado?.requestPermission) return;
  const p = await arquivoLigado.requestPermission({ mode: "readwrite" });
  arquivoPrecisaPermissao = p !== "granted";
  if (!arquivoPrecisaPermissao) await gravarArquivo();
  ouvintes.forEach((f) => f());
}

async function gravarArquivo(): Promise<void> {
  if (!arquivoLigado || arquivoPrecisaPermissao) return;
  try {
    const w = await arquivoLigado.createWritable();
    await w.write(serializar());
    await w.close();
    ultimaGravacaoArquivo = new Date().toISOString();
    erroArquivo = null;
  } catch (e) {
    erroArquivo = e instanceof Error ? e.message : String(e);
    arquivoPrecisaPermissao = true;
  }
  ouvintes.forEach((f) => f());
}

/* ─── Gravação ───────────────────────────────────────── */

let timer: ReturnType<typeof setTimeout> | null = null;

function agendarGravacao() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void gravarAgora(), 400);
}

/** Grava já o que estiver pendente (usado ao importar e ao fechar/esconder a aba). */
export async function gravarAgora(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  await idbSet("dados", dados);
  await gravarArquivo();
}

if (typeof window !== "undefined") {
  const flush = () => {
    if (timer) void gravarAgora();
  };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

export async function iniciarStore(): Promise<void> {
  try {
    const salvo = await idbGet<ValkData>("dados");
    if (salvo && salvo.formato === FORMATO) dados = normalizar(salvo);
    const h = await idbGet<FileHandle>("arquivo");
    if (h) {
      arquivoLigado = h;
      const p = h.queryPermission ? await h.queryPermission({ mode: "readwrite" }) : "granted";
      arquivoPrecisaPermissao = p !== "granted";
    }
  } catch (e) {
    console.error("Não foi possível abrir o armazenamento local:", e);
  }
  // Pede ao navegador para não apagar os dados sozinho quando o disco enche.
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* sem suporte */
  }
}

/* ─── Exportar / importar ────────────────────────────── */

export function serializar(): string {
  return JSON.stringify({ ...dados, exportado_em: new Date().toISOString() }, null, 2);
}

function baixar(nome: string, conteudo: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function baixarBackup() {
  baixar(`valkaim-${hojeISO()}.json`, serializar(), "application/json");
  try {
    localStorage.setItem("valkaim-ultimo-backup", new Date().toISOString());
  } catch {
    /* sem storage */
  }
}

export function ultimoBackup(): string | null {
  try {
    return localStorage.getItem("valkaim-ultimo-backup");
  } catch {
    return null;
  }
}

/** Garante que um arquivo antigo ou feito à mão tenha todos os campos. */
function nomePadrao(value: string): string {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizar(bruto: Partial<ValkData>): ValkData {
  const base = dadosVazios();
  const d: ValkData = {
    ...base,
    ...bruto,
    formato: FORMATO,
    versao: VERSAO,
    metas: { ...base.metas, ...(bruto.metas ?? {}) },
  };
  for (const k of ["diario", "kovaaks", "aimlab", "aimbeast", "partidas", "erros_partida", "reacao", "mentalidade", "treino_forca", "aquecimento", "valox_sessions"] as const) {
    if (!Array.isArray(d[k])) (d as unknown as Record<string, unknown[]>)[k] = [];
  }
  d.diario = d.diario.map((r) => ({ ...diaPadrao(r.date), ...r }));

  // Repair the single capture shown by the user: VALOX returned the collection
  // key "runs" instead of its exercise label. The user confirmed this run was
  // Quick fine-tune, and its displayed score/accuracy identify the record.
  d.valox_sessions = d.valox_sessions.map((session) => {
    const isConfirmedQuickFineTune =
      session.date === "2026-12-04" &&
      session.type === "VALOX automático" &&
      session.notes.includes("Precisão: 84.15841584158416%") &&
      session.exercises.some((exercise) =>
        nomePadrao(exercise.name) === "runs" && exercise.value === 206206
      );
    if (!isConfirmedQuickFineTune) return session;
    return {
      ...session,
      type: "A",
      duration: Math.max(session.duration, 8),
      exercises: session.exercises.map((exercise) =>
        nomePadrao(exercise.name) === "runs"
          ? { ...exercise, name: "Quick fine-tune" }
          : exercise
      ),
    };
  });
  d.kovaaks = d.kovaaks.map((k) => ({ ...k, play_time_minutes: Number(k.play_time_minutes) || 1 }));
  d.aimlab = d.aimlab.map((a) => ({ ...a, play_time_minutes: Number(a.play_time_minutes) || 1 }));
  d.aimbeast = d.aimbeast.map((a) => ({ ...a, play_time_minutes: Number(a.play_time_minutes) || 1 }));
  d.alongamento = rotinaValida(bruto.alongamento);
  if (!d.classificacao || typeof d.classificacao !== "object" || Array.isArray(d.classificacao)) d.classificacao = {};
  d.treino_forca = d.treino_forca.map((t) => ({ ...t, exercises: Array.isArray(t.exercises) ? t.exercises : [] }));
  const maior = Math.max(
    0,
    ...[d.kovaaks, d.aimlab, d.aimbeast, d.partidas, d.erros_partida, d.reacao, d.mentalidade, d.treino_forca, d.aquecimento, d.valox_sessions].flatMap((l) =>
      (l as { id: number }[]).map((x) => Number(x.id) || 0),
    ),
  );
  d.proximo_id = Math.max(Number(d.proximo_id) || 1, maior + 1);
  delete d.exportado_em;
  return d;
}

export function validarArquivo(texto: string): ValkData {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new Error("O arquivo não é um JSON válido.");
  }
  if (!bruto || typeof bruto !== "object" || (bruto as { formato?: string }).formato !== FORMATO) {
    throw new Error('Esse arquivo não é um backup do ValkAim (falta "formato": "valkaim").');
  }
  const v = Number((bruto as { versao?: number }).versao);
  if (v > VERSAO) {
    throw new Error(`Esse backup é da versão ${v} do formato, mais nova que este app (${VERSAO}). Atualize a página.`);
  }
  return normalizar(bruto as Partial<ValkData>);
}

/** Substitui tudo pelo conteúdo do arquivo. */
export async function importarSubstituindo(novo: ValkData) {
  alterar((d) => {
    Object.assign(d, novo);
  });
  await gravarAgora();
}

/** Junta o arquivo com o que já existe, sem duplicar (por data/conteúdo). */
export async function importarJuntando(novo: ValkData): Promise<number> {
  const n = juntar(novo);
  await gravarAgora();
  return n;
}

function juntar(novo: ValkData): number {
  return alterar((d) => juntarEm(d, novo));
}

/**
 * Junta `novo` dentro de `d` sem duplicar (por data/conteúdo). Itens que vêm de `novo` ganham ids
 * novos de `d`. Usado no importar backup e quando um aparelho entra na sincronização pela primeira vez.
 */
export function juntarEm(d: ValkData, novo: ValkData): number {
  let adicionados = 0;
  const porData = new Map(d.diario.map((r) => [r.date, r]));
  for (const r of novo.diario) {
    if (!porData.has(r.date)) {
      d.diario.push(r);
      adicionados++;
    }
  }
  const juntar = <T extends { id: number }>(atual: T[], vindo: T[], chave: (x: T) => string) => {
    const vistos = new Set(atual.map(chave));
    for (const x of vindo) {
      const k = chave(x);
      if (vistos.has(k)) continue;
      vistos.add(k);
      atual.push({ ...x, id: d.proximo_id++ });
      adicionados++;
    }
  };
  juntar(d.kovaaks, novo.kovaaks, (x) => `${x.scenario_name}|${x.date}|${x.score}`);
  juntar(d.aimlab, novo.aimlab, (x) => `${x.task_name}|${x.date}|${x.score}`);
  juntar(d.aimbeast, novo.aimbeast, (x) => x.chave || `${x.scenario_name}|${x.date}|${x.score}`);
  juntar(d.partidas, novo.partidas, (x) => x.match_id ?? `${x.date}|${x.match_type}|${x.id}`);
  juntar(d.erros_partida, novo.erros_partida, (x) => `${x.date}|${x.map}|${x.agent}|${x.created_at}`);
  juntar(d.reacao, novo.reacao, (x) => `${x.date}|${x.attempts_ms.join(",")}`);
  juntar(d.mentalidade, novo.mentalidade, (x) => `${x.date}|${x.negative_thought}`);
  juntar(d.treino_forca, novo.treino_forca, (x) => x.date);
  juntar(d.aquecimento, novo.aquecimento, (x) => x.scenario_name.toLowerCase());
  juntar(d.valox_sessions, novo.valox_sessions, (x) => x.source_id || `${x.date}|${x.type}|${x.duration}|${x.exercises.map((e) => e.name + ":" + e.value).join(",")}`);
  if (!d.alongamento && novo.alongamento) d.alongamento = novo.alongamento;
  for (const [k, v] of Object.entries(novo.classificacao ?? {})) {
    if (!d.classificacao[k]) {
      d.classificacao[k] = v;
      adicionados++;
    }
  }
  return adicionados;
}

/** Troca todos os dados de uma vez (usado pela sincronização entre aparelhos). */
export async function substituirDados(novo: ValkData) {
  alterar((d) => {
    for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k];
    Object.assign(d, novo);
  });
  await gravarAgora();
}

/** Valida um objeto (vindo da sincronização) como dados do ValkAim. */
export function normalizarDados(bruto: unknown): ValkData {
  if (!bruto || typeof bruto !== "object" || (bruto as { formato?: string }).formato !== FORMATO) {
    throw new Error("A cópia na nuvem não é um backup do ValkAim.");
  }
  if (Number((bruto as { versao?: number }).versao) > VERSAO) {
    throw new Error("A cópia na nuvem é de uma versão mais nova do ValkAim. Atualize a página.");
  }
  return normalizar(bruto as Partial<ValkData>);
}

export async function apagarTudo() {
  alterar((d) => {
    Object.assign(d, dadosVazios());
  });
  await gravarAgora();
}

/* ─── CSV (abre no Excel / Google Sheets) ─────────────── */

function celulaCSV(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = Array.isArray(v) ? v.join(" ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function paraCSV(linhas: Record<string, unknown>[]): string {
  if (!linhas.length) return "";
  const cols = Array.from(new Set(linhas.flatMap((l) => Object.keys(l))));
  const corpo = linhas.map((l) => cols.map((c) => celulaCSV(l[c])).join(","));
  // BOM para o Excel abrir acentos certo
  return "﻿" + [cols.join(","), ...corpo].join("\r\n");
}

export const AREAS_CSV: { chave: keyof ValkData; nome: string }[] = [
  { chave: "diario", nome: "Diário" },
  { chave: "kovaaks", nome: "KovaaK's" },
  { chave: "aimlab", nome: "Aim Lab" },
  { chave: "aimbeast", nome: "Aimbeast" },
  { chave: "partidas", nome: "Partidas" },
  { chave: "erros_partida", nome: "Erros de partida" },
  { chave: "reacao", nome: "Teste de reação" },
  { chave: "mentalidade", nome: "Mentalidade" },
  { chave: "treino_forca", nome: "Treino de força" },
];

export function baixarCSV(area: keyof ValkData) {
  let linhas = (dados[area] as unknown as Record<string, unknown>[]) ?? [];
  if (area === "treino_forca") {
    linhas = dados.treino_forca.flatMap((t) =>
      t.exercises.map((e) => ({ date: t.date, workout_type: t.workout_type, workout_notes: t.notes, ...e })),
    );
  }
  if (area === "mentalidade") {
    linhas = dados.mentalidade.map((m) => ({ ...m, evidence_image_url: m.evidence_image_url ? "(imagem no backup JSON)" : "" }));
  }
  baixar(`valkaim-${String(area)}-${hojeISO()}.csv`, paraCSV(linhas), "text/csv;charset=utf-8");
}
