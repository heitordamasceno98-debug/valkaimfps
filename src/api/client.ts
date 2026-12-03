/* Tipos e funções de dados do ValkAim (versão local, sem servidor). */
import {
  alterar,
  getDados,
  hojeISO,
  novoId,
  CENARIOS_RAMP_PADRAO,
  diaPadrao,
  type DiaRegistro,
  type Metas,
} from "@/data/store";
import { playedCores, isWarmupDone } from "@/data/warmup";


/* ─── Interfaces ─────────────────────────────────────── */

export interface HealthCheckResponse {
  status: string;
  app: string;
  version: string;
  timestamp: string;
}

export interface TestDataPoint {
  date: string;
  score: number;
  accuracy: number;
  headshot_percentage: number;
}

export interface TrainingSession {
  id?: number;
  date: string;
  game: string;
  scenario: string;
  score: number;
  accuracy: number;
  headshot_percentage: number;
  duration_minutes: number;
  notes?: string;
}

export interface KovaaksSession {
  id: number;
  date: string;
  scenario_name: string;
  score: number;
  play_time_minutes: number;
}

export interface AimlabSession {
  id: number;
  task_id?: number | null;
  date: string;
  task_name: string;
  score: number;
  accuracy?: number | null;
  play_time_minutes: number;
}

export interface WarmupScenarioStatus {
  scenario_name: string;
  completed: boolean;
}

export interface DailySummary {
  date: string;
  is_weekday?: boolean;
  workout_required?: boolean;
  strength_workout_id?: number | null;
  strength_workout_type?: string | null;
  strength_workout_exercise_count?: number;

  // Fisiologia & Saúde
  warmup_done: boolean;
  warmup_scenarios: WarmupScenarioStatus[];
  stretching_done: boolean;
  water_ml: number;
  water_target_ml: number;
  sleep_hours?: number | null;
  energy_level?: number | null;

  // Treino Físico & Cardio (Esteira)
  cardio_done: boolean;
  cardio_minutes: number;
  cardio_type: string;
  target_cardio_minutes: number;
  workout_done: boolean;
  total_physical_minutes?: number;

  // Treino de Mira
  kovaaks_time: number;
  aimlab_time: number;
  aimbeast_time: number;
  /** Minutos lançados à mão (sem as runs importadas). */
  aimlab_manual_minutes?: number;
  aimbeast_manual_minutes?: number;
  total_aim_time: number;
  target_aim_time: number;

  // In-Game Practice
  the_range_done: boolean;
  dms_played: number;
  target_dms: number;
  comp_played: number;
  target_comp_matches: number;
  /** Partidas que contam na meta do dia: DM e competitiva valem o mesmo (1 cada). */
  effective_dms?: number;
  /** Meta de partidas do dia = DMs + ranqueadas definidas no perfil. */
  target_partidas?: number;

  // VOD & Análise
  vod_review_minutes: number;
  target_vod_minutes: number;
  vod_notes?: string | null;

  // Anti-Doomscrolling
  wasted_time_minutes: number;
  wasted_time_notes?: string | null;

  // Score de Disciplina Diária (0-100%)
  discipline_score: number;
}

export interface RoutineConfig {
  target_water_ml: number;
  target_aim_minutes: number;
  target_dms: number;
  target_comp_matches: number;
  target_vod_minutes: number;
  target_cardio_minutes: number;
  system_start_date?: string;
  rpg_player_name?: string;
  rpg_hunter_title?: string;
  the_range_ativo?: boolean;
  treino_fisico_ativo?: boolean;
}

export interface RpgAttribute {
  code: string;
  name: string;
  value: number;
  base: number;
  bonus: number;
  description: string;
  color: string;
}

export interface RpgDailyQuest {
  id: string;
  title: string;
  category: string;
  current: number;
  target: number;
  unit: string;
  completed: boolean;
  xp_reward: number;
  attribute_reward: string;
  icon: string;
}

export interface RpgStatusResponse {
  player_name: string;
  hunter_title: string;
  hunter_rank: string;
  hunter_rank_letter: string;
  hunter_rank_color: string;
  level: number;
  total_xp: number;
  current_level_base_xp: number;
  next_level_xp: number;
  xp_progress_percent: number;
  xp_to_next_level: number;
  system_start_date: string;
  days_active: number;
  current_streak: number;
  attributes: Record<string, RpgAttribute>;
  daily_quests: RpgDailyQuest[];
  all_daily_quests_completed: boolean;
  daily_reward_claimed: boolean;
  recent_system_logs: string[];
}

export interface HabitUpdatePayload {
  warmup_done?: boolean;
  stretching_done?: boolean;
  the_range_done?: boolean;
  water_ml?: number;
  sleep_hours?: number | null;
  energy_level?: number | null;
  cardio_done?: boolean;
  cardio_minutes?: number;
  cardio_type?: string;
  workout_done?: boolean;
  workout_notes?: string | null;
  aimlab_time_minutes?: number;
  aimbeast_time_minutes?: number;
  vod_review_minutes?: number;
  vod_notes?: string | null;
  wasted_time_minutes?: number;
  wasted_time_notes?: string | null;
}

export interface ValorantMatchRecord {
  id: number;
  date: string;
  match_type: string;
  map?: string;
  kda?: string;
  hs_percent?: number;
  agent?: string;
  score?: string | number;
  match_id?: string;
}


// ── Strength Workout & Load Tracking API ──
export interface StrengthWorkoutExercise {
  id?: number;
  workout_id?: number;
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

export interface StrengthWorkout {
  id: number;
  date: string;
  workout_type: string;
  notes?: string | null;
  exercises: StrengthWorkoutExercise[];
  created_at: string;
  updated_at: string;
}

export interface StrengthWorkoutCreate {
  date: string;
  workout_type: string;
  notes?: string | null;
  exercises: StrengthWorkoutExercise[];
}

export interface ExerciseHistoryItem {
  date: string;
  workout_type: string;
  exercise_name: string;
  set1_weight_kg?: number | null;
  set1_reps?: number | null;
  set1_rpe?: number | null;
  set2_weight_kg?: number | null;
  set2_reps?: number | null;
  set2_rpe?: number | null;
  target_next_session?: string | null;
  notes?: string | null;
}

export interface WorkoutTemplateExercise {
  exercise_name: string;
  suggested_target: string;
}

export interface WorkoutTemplate {
  workout_type: string;
  title: string;
  exercises: WorkoutTemplateExercise[];
}

export interface ThoughtRecord {
  id: number;
  date: string;
  negative_thought: string;
  evidence_text: string | null;
  evidence_image_url: string | null;
  useful_thought: string;
  created_at: string;
  updated_at: string;
}
export interface ThoughtRecordPayload {
  date: string;
  negative_thought: string;
  evidence_text: string | null;
  evidence_image_url: string | null;
  useful_thought: string;
}
export interface ReactionSession {
  id: number;
  date: string;
  attempts_ms: number[];
  avg_ms: number;
  best_ms: number;
  false_starts: number;
  created_at: string;
}
export interface ReactionDayStats {
  date: string;
  sessions: number;
  attempts: number;
  avg_ms: number;
  best_ms: number;
}
export interface ReactionHistory {
  days: ReactionDayStats[];
  sessions: ReactionSession[];
}

/* ─── Implementação local ───────────────────────────────
 * Esta versão do ValkAim não tem servidor: cada função abaixo lê e grava no armazenamento
 * do navegador (src/data/store.ts). Os nomes e formatos de resposta são os mesmos da API
 * antiga, então as telas não precisaram mudar.
 */

const agoraISO = () => new Date().toISOString();

function erro(msg: string): never {
  throw new Error(msg);
}

const diaVazio = diaPadrao;

function acharDia(date: string): DiaRegistro | undefined {
  return getDados().diario.find((d) => d.date === date);
}

function diaParaEditar(date: string): DiaRegistro {
  let r = getDados().diario.find((d) => d.date === date);
  if (!r) {
    r = diaVazio(date);
    getDados().diario.push(r);
  }
  return r;
}

function ehDiaDeSemana(date: string): boolean {
  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(d.getTime())) return true;
  const w = d.getDay(); // 0 = domingo
  return w >= 1 && w <= 5;
}

function metas(): Metas {
  return getDados().metas;
}

/* ─── Health (não há servidor: sempre "ok") ─────────── */

export async function getHealthCheck(): Promise<HealthCheckResponse> {
  return { status: "ok", app: "ValkAim", version: "1.0.0", timestamp: agoraISO() };
}

/* ─── Sessões de treino ──────────────────────────────── */

export async function getKovaaksSessions(): Promise<KovaaksSession[]> {
  return [...getDados().kovaaks].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export async function getAimlabSessions(limit: number = 100): Promise<AimlabSession[]> {
  return [...getDados().aimlab].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, limit);
}

export interface AimbeastSession {
  id: number;
  date: string;
  scenario_name: string;
  score: number;
  accuracy?: number | null;
  play_time_minutes: number;
  modo?: string | null;
}

export async function getAimbeastSessions(limit: number = 200): Promise<AimbeastSession[]> {
  return [...getDados().aimbeast].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, limit);
}

export async function deleteAimbeastSession(id: number) {
  alterar((d) => {
    d.aimbeast = d.aimbeast.filter((x) => x.id !== id);
  });
}

export async function updateKovaaksSession(id: number, updates: Partial<KovaaksSession>) {
  return alterar((d) => {
    const s = d.kovaaks.find((x) => x.id === id) ?? erro("Sessão não encontrada.");
    Object.assign(s, updates, { id });
    return s;
  });
}

export async function deleteKovaaksSession(id: number) {
  alterar((d) => {
    d.kovaaks = d.kovaaks.filter((x) => x.id !== id);
  });
}

export async function updateAimlabSession(id: number, updates: Partial<AimlabSession>) {
  return alterar((d) => {
    const s = d.aimlab.find((x) => x.id === id) ?? erro("Sessão não encontrada.");
    Object.assign(s, updates, { id });
    return s;
  });
}

export async function deleteAimlabSession(id: number) {
  alterar((d) => {
    d.aimlab = d.aimlab.filter((x) => x.id !== id);
  });
}

/* ─── Partidas (registro manual) ─────────────────────── */

export async function getValorantMatches(): Promise<ValorantMatchRecord[]> {
  return [...getDados().partidas].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export async function addValorantMatch(date: string, matchType: "DM" | "Comp") {
  return alterar((d) => {
    const m = { id: novoId(), date, match_type: matchType };
    d.partidas.push(m);
    return m;
  });
}

/** Remove a última partida daquele tipo no dia (botão "−"). */
export async function removeLastValorantMatch(date: string, matchType: "DM" | "Comp") {
  alterar((d) => {
    const doDia = d.partidas.filter((p) => p.date === date && p.match_type.toLowerCase() === matchType.toLowerCase());
    const ultima = doDia.sort((a, b) => b.id - a.id)[0];
    if (ultima) d.partidas = d.partidas.filter((p) => p.id !== ultima.id);
  });
}

export async function updateValorantMatch(id: number, updates: Partial<ValorantMatchRecord>) {
  return alterar((d) => {
    const m = d.partidas.find((x) => x.id === id) ?? erro("Partida não encontrada.");
    Object.assign(m, updates, { id });
    return m;
  });
}

export async function deleteValorantMatch(id: number) {
  alterar((d) => {
    d.partidas = d.partidas.filter((x) => x.id !== id);
  });
}

/* ─── Aquecimento ────────────────────────────────────── */

export async function getWarmupScenarios(): Promise<{ id: number; scenario_name: string }[]> {
  return getDados().aquecimento;
}

export async function addWarmupScenario(name: string) {
  const nome = name.trim();
  if (!nome) erro("Digite o nome do cenário.");
  return alterar((d) => {
    if (d.aquecimento.some((s) => s.scenario_name.toLowerCase() === nome.toLowerCase())) {
      erro("Esse cenário já está no aquecimento.");
    }
    const s = { id: novoId(), scenario_name: nome };
    d.aquecimento.push(s);
    return s;
  });
}

export async function removeWarmupScenario(id: number) {
  alterar((d) => {
    d.aquecimento = d.aquecimento.filter((s) => s.id !== id);
  });
}

export async function resetWarmupScenarios(): Promise<{ id: number; scenario_name: string }[]> {
  return alterar((d) => {
    d.aquecimento = CENARIOS_RAMP_PADRAO.map((scenario_name) => ({ id: novoId(), scenario_name }));
    return d.aquecimento;
  });
}

/* ─── Metas ──────────────────────────────────────────── */

export async function getRoutineConfig(): Promise<RoutineConfig> {
  return { ...metas() } as unknown as RoutineConfig;
}

export async function updateRoutineConfig(config: Partial<RoutineConfig>): Promise<RoutineConfig> {
  return alterar((d) => {
    const chaves = Object.keys(d.metas) as (keyof Metas)[];
    for (const k of chaves) {
      const v = (config as Record<string, unknown>)[k];
      if (v !== undefined && v !== null) (d.metas as unknown as Record<string, unknown>)[k] = v;
    }
    return { ...d.metas } as unknown as RoutineConfig;
  });
}

/* ─── Rotina diária ──────────────────────────────────── */

/** Meta diária de partidas: DM e competitiva contam igual; a pessoa escolhe quantas de cada no perfil. */
export function metaPartidas(m: { target_dms?: number; target_comp_matches?: number }): number {
  return Math.max(0, m.target_dms || 0) + Math.max(0, m.target_comp_matches || 0);
}

function calcularDisciplina(p: {
  water: number;
  cardioDone: boolean;
  cardioMin: number;
  totalAim: number;
  warmup: boolean;
  stretching: boolean;
  range: boolean;
  dms: number;
  comp: number;
  vod: number;
  workout: boolean;
  date: string;
}): number {
  const m = metas();
  let score = 0;
  if (m.target_water_ml > 0) score += Math.min(1, p.water / m.target_water_ml) * 15;

  const fisicoAtivo = m.treino_fisico_ativo !== false;
  const metaJogo = metaPartidas(m);
  if (fisicoAtivo) {
    const cardioOk = p.cardioDone || (m.target_cardio_minutes > 0 && p.cardioMin >= m.target_cardio_minutes);
    const pesoCardio = ehDiaDeSemana(p.date) ? 7.5 : 15;
    if (cardioOk) score += pesoCardio;
    else if (m.target_cardio_minutes > 0) score += Math.min(1, p.cardioMin / m.target_cardio_minutes) * pesoCardio;
    if (ehDiaDeSemana(p.date) && p.workout) score += 7.5;
  }

  if (m.target_aim_minutes > 0) score += Math.min(1, p.totalAim / m.target_aim_minutes) * 20;
  if (p.warmup) score += 7;
  if (p.stretching) score += 4;
  if (m.the_range_ativo !== false && p.range) score += 4;

  const partidas = p.dms + p.comp;
  if (metaJogo > 0) score += Math.min(1, partidas / metaJogo) * 15;
  if (m.target_vod_minutes > 0) score += Math.min(1, p.vod / m.target_vod_minutes) * 20;

  // Itens desligados no perfil saem da conta: o que sobra vale 100 sozinho
  const maximo = 100 - (m.the_range_ativo === false ? 4 : 0) - (fisicoAtivo ? 0 : 15) - (metaJogo > 0 ? 0 : 15);
  score = (score * 100) / maximo;
  return Math.min(100, Math.max(0, Math.round(score)));
}

function resumoDoDia(date: string): DailySummary {
  const d = getDados();
  const m = metas();
  const r = acharDia(date) ?? diaVazio(date);

  const kov = d.kovaaks.filter((k) => k.date === date);
  const al = d.aimlab.filter((a) => a.date === date);
  const ab = d.aimbeast.filter((a) => a.date === date);
  const kovaaksTime = kov.reduce((s, k) => s + (k.play_time_minutes || 0), 0);
  const aimlabTime = r.aimlab_time_minutes + al.reduce((s, a) => s + (a.play_time_minutes || 0), 0);
  const partidas = d.partidas.filter((p) => p.date === date);
  const dms = partidas.filter((p) => p.match_type.toLowerCase() === "dm").length;
  const comp = partidas.filter((p) => p.match_type.toLowerCase() === "comp").length;

  const cores = playedCores([...kov.map((k) => k.scenario_name), ...al.map((a) => a.task_name), ...ab.map((a) => a.scenario_name)]);
  const aimbeastTime = r.aimbeast_time_minutes + ab.reduce((s, a) => s + (a.play_time_minutes || 0), 0);
  const warmupScenarios = d.aquecimento.map((w) => ({
    scenario_name: w.scenario_name,
    completed: isWarmupDone(w.scenario_name, cores),
  }));
  const autoWarmup = warmupScenarios.length > 0 && warmupScenarios.every((w) => w.completed);
  const warmup = r.warmup_done || autoWarmup;

  const treino = d.treino_forca.find((t) => t.date === date);
  const workoutDone = r.workout_done || !!treino;
  const totalAim = kovaaksTime + aimlabTime + aimbeastTime;

  return {
    date,
    is_weekday: ehDiaDeSemana(date),
    workout_required: ehDiaDeSemana(date),
    strength_workout_id: treino?.id ?? null,
    strength_workout_type: treino?.workout_type ?? null,
    strength_workout_exercise_count: treino?.exercises.length ?? 0,
    warmup_done: warmup,
    warmup_scenarios: warmupScenarios,
    stretching_done: r.stretching_done,
    water_ml: r.water_ml,
    water_target_ml: m.target_water_ml,
    sleep_hours: r.sleep_hours,
    energy_level: r.energy_level,
    cardio_done: r.cardio_done,
    cardio_minutes: r.cardio_minutes,
    cardio_type: r.cardio_type,
    target_cardio_minutes: m.target_cardio_minutes,
    workout_done: workoutDone,
    total_physical_minutes: r.cardio_minutes + (workoutDone ? 15 : 0),
    kovaaks_time: kovaaksTime,
    aimlab_time: aimlabTime,
    aimbeast_time: aimbeastTime,
    aimlab_manual_minutes: r.aimlab_time_minutes,
    aimbeast_manual_minutes: r.aimbeast_time_minutes,
    total_aim_time: totalAim,
    target_aim_time: m.target_aim_minutes,
    the_range_done: r.the_range_done,
    dms_played: dms,
    target_dms: m.target_dms,
    comp_played: comp,
    target_comp_matches: m.target_comp_matches,
    effective_dms: dms + comp,
    target_partidas: metaPartidas(m),
    vod_review_minutes: r.vod_review_minutes,
    target_vod_minutes: m.target_vod_minutes,
    vod_notes: r.vod_notes,
    wasted_time_minutes: r.wasted_time_minutes,
    wasted_time_notes: r.wasted_time_notes,
    discipline_score: calcularDisciplina({
      water: r.water_ml,
      cardioDone: r.cardio_done,
      cardioMin: r.cardio_minutes,
      totalAim,
      warmup,
      stretching: r.stretching_done,
      range: r.the_range_done,
      dms,
      comp,
      vod: r.vod_review_minutes,
      workout: workoutDone,
      date,
    }),
  };
}

export async function getDailySummary(dateStr: string): Promise<DailySummary> {
  return resumoDoDia(dateStr);
}

export interface DailyHistoryPoint {
  date: string;
  has_data: boolean;
  discipline_score: number;
  sleep_hours: number | null;
  energy_level: number | null;
  water_ml: number;
  water_target_ml: number;
  total_aim_time: number;
  kovaaks_time: number;
  aimlab_time: number;
  aimbeast_time: number;
  target_aim_time: number;
  warmup_done: boolean;
  warmup_completed: number;
  warmup_total: number;
  stretching_done: boolean;
  the_range_done: boolean;
  cardio_minutes: number;
  target_cardio_minutes: number;
  workout_done: boolean;
  workout_required: boolean;
  dms_played: number;
  comp_played: number;
  effective_dms: number;
  target_dms: number;
  target_partidas: number;
  vod_review_minutes: number;
  target_vod_minutes: number;
}

export async function getDailyHistory(endDate: string, days: number = 14): Promise<DailyHistoryPoint[]> {
  const n = Math.max(1, Math.min(days, 60));
  const fim = new Date(`${endDate}T12:00:00`);
  const pontos: DailyHistoryPoint[] = [];
  const r1 = (x: number) => Math.round(x * 10) / 10;
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(fim);
    dt.setDate(fim.getDate() - i);
    const date = hojeISO(dt);
    const s = resumoDoDia(date);
    pontos.push({
      date,
      has_data: !!acharDia(date) || s.total_aim_time > 0 || s.dms_played > 0 || s.comp_played > 0 || s.workout_done,
      discipline_score: s.discipline_score,
      sleep_hours: s.sleep_hours ?? null,
      energy_level: s.energy_level ?? null,
      water_ml: s.water_ml,
      water_target_ml: s.water_target_ml,
      total_aim_time: r1(s.total_aim_time),
      kovaaks_time: r1(s.kovaaks_time),
      aimlab_time: r1(s.aimlab_time),
      aimbeast_time: r1(s.aimbeast_time),
      target_aim_time: s.target_aim_time,
      warmup_done: s.warmup_done,
      warmup_completed: s.warmup_scenarios.filter((w) => w.completed).length,
      warmup_total: s.warmup_scenarios.length,
      stretching_done: s.stretching_done,
      the_range_done: s.the_range_done,
      cardio_minutes: s.cardio_minutes,
      target_cardio_minutes: s.target_cardio_minutes,
      workout_done: s.workout_done,
      workout_required: !!s.workout_required,
      dms_played: s.dms_played,
      comp_played: s.comp_played,
      effective_dms: s.effective_dms ?? 0,
      target_dms: s.target_dms,
      target_partidas: s.target_partidas ?? s.target_dms,
      vod_review_minutes: s.vod_review_minutes,
      target_vod_minutes: s.target_vod_minutes,
    });
  }
  return pontos;
}

export async function updateDailyHabits(dateStr: string, payload: HabitUpdatePayload) {
  alterar(() => {
    const r = diaParaEditar(dateStr);
    const p = payload as Record<string, unknown>;
    const naoNegativos = new Set([
      "water_ml",
      "cardio_minutes",
      "aimlab_time_minutes",
      "aimbeast_time_minutes",
      "vod_review_minutes",
      "wasted_time_minutes",
    ]);
    for (const [k, v] of Object.entries(p)) {
      if (v === undefined || !(k in r)) continue;
      (r as unknown as Record<string, unknown>)[k] = naoNegativos.has(k) ? Math.max(0, Number(v) || 0) : v;
    }
  });
  return { success: true, message: "Rotina atualizada com sucesso!" };
}

export async function addDailyWater(dateStr: string, amountMl: number) {
  return alterar(() => {
    const r = diaParaEditar(dateStr);
    r.water_ml = Math.max(0, r.water_ml + amountMl);
    return { success: true, water_ml: r.water_ml };
  });
}

export async function addDailyDistraction(dateStr: string, minutes: number, notes?: string) {
  return alterar(() => {
    const r = diaParaEditar(dateStr);
    r.wasted_time_minutes = Math.max(0, r.wasted_time_minutes + minutes);
    if (notes) r.wasted_time_notes = `${r.wasted_time_notes ?? ""}\n• +${minutes}m: ${notes}`.trim();
    return { success: true, wasted_time_minutes: r.wasted_time_minutes };
  });
}

/* ─── RPG / Protocolo do Atleta ──────────────────────── */

function rankDoNivel(level: number): [string, string, string] {
  if (level < 11) return ["Tier E — Aspirante", "E", "#a0aec0"];
  if (level < 26) return ["Tier D — Praticante Consistente", "D", "#48bb78"];
  if (level < 46) return ["Tier C — Competidor Focado", "C", "#38bdf8"];
  if (level < 66) return ["Tier B — Atleta Avançado", "B", "#818cf8"];
  if (level < 86) return ["Tier A — Alto Rendimento", "A", "#f59e0b"];
  if (level < 100) return ["Tier S — Atleta Elite Pro", "S", "#ef4444"];
  if (level < 150) return ["Tier S+ — Master Champion", "S+", "#ec4899"];
  return ["Tier EX — Lenda da Performance", "EX", "#a855f7"];
}

function nivelDoXp(xp: number): [number, number, number, number, number] {
  if (xp <= 0) return [1, 0, 75, 0, 75];
  const level = 1 + Math.floor(Math.sqrt(xp / 75));
  const base = 75 * (level - 1) ** 2;
  const prox = 75 * level ** 2;
  const faixa = prox - base;
  const pct = faixa > 0 ? Math.min(100, Math.max(0, ((xp - base) / faixa) * 100)) : 100;
  return [level, base, prox, Math.round(pct * 10) / 10, Math.max(0, prox - xp)];
}

export async function getRpgStatus(date?: string): Promise<RpgStatusResponse> {
  const d = getDados();
  const m = metas();
  const alvo = date ?? hojeISO();
  const inicio = m.system_start_date || alvo;
  const fisicoAtivo = m.treino_fisico_ativo !== false;
  const metaJogo = metaPartidas(m);
  const metasAtivas =
    (m.target_water_ml > 0 ? 1 : 0) +
    (fisicoAtivo ? 1 : 0) +
    (m.target_aim_minutes > 0 ? 1 : 0) +
    (metaJogo > 0 ? 1 : 0) +
    (m.target_vod_minutes > 0 ? 1 : 0);

  const somaPorData = <T extends { date: string }>(lista: T[], valor: (x: T) => number) => {
    const out = new Map<string, number>();
    for (const x of lista) if (x.date >= inicio) out.set(x.date, (out.get(x.date) ?? 0) + valor(x));
    return out;
  };
  const rotinas = new Map(d.diario.filter((r) => r.date >= inicio).map((r) => [r.date, r]));
  const treinos = new Map(d.treino_forca.filter((t) => t.date >= inicio).map((t) => [t.date, t]));
  const kovTempo = somaPorData(d.kovaaks, (k) => k.play_time_minutes || 0);
  const kovQtd = somaPorData(d.kovaaks, () => 1);
  const alTempo = somaPorData(d.aimlab, (a) => a.play_time_minutes || 0);
  const alQtd = somaPorData(d.aimlab, () => 1);
  const abTempo = somaPorData(d.aimbeast, (a) => a.play_time_minutes || 0);
  const abQtd = somaPorData(d.aimbeast, () => 1);
  const dmsPorData = somaPorData(d.partidas.filter((p) => p.match_type.toLowerCase() === "dm"), () => 1);
  const compPorData = somaPorData(d.partidas.filter((p) => p.match_type.toLowerCase() === "comp"), () => 1);

  let xp = 0;
  let vit = 0,
    forc = 0,
    agi = 0,
    per = 0,
    dis = 0;
  let streak = 0,
    seguidos = 0;

  const datas = [...new Set([...rotinas.keys(), ...treinos.keys(), ...kovTempo.keys(), ...alTempo.keys(), ...abTempo.keys(), ...dmsPorData.keys(), alvo])]
    .filter((x) => x >= inicio)
    .sort();

  for (const dia of datas) {
    const r = rotinas.get(dia);
    const water = r?.water_ml ?? 0;
    const cardioMin = r?.cardio_minutes ?? 0;
    const workout = (r?.workout_done ?? false) || treinos.has(dia);
    const vod = r?.vod_review_minutes ?? 0;
    const kt = kovTempo.get(dia) ?? 0;
    const at = (alTempo.get(dia) ?? 0) + (r?.aimlab_time_minutes ?? 0);
    const aimDia = kt + at + (abTempo.get(dia) ?? 0) + (r?.aimbeast_time_minutes ?? 0);
    const aimQtd = (kovQtd.get(dia) ?? 0) + (alQtd.get(dia) ?? 0) + (abQtd.get(dia) ?? 0);
    const efetivas = (dmsPorData.get(dia) ?? 0) + (compPorData.get(dia) ?? 0);

    let waterXp = Math.min(60, Math.floor(water / 50));
    if (m.target_water_ml > 0 && water >= m.target_water_ml) {
      waterXp += 50;
      vit += 3;
    } else if (water > 0 && m.target_water_ml > 0) vit += Math.min(2, Math.floor((water / m.target_water_ml) * 3));
    if (r?.sleep_hours && r.sleep_hours >= 7) {
      vit += 1;
      waterXp += 20;
    }
    xp += waterXp;

    const cardioOk = (r?.cardio_done ?? false) || (m.target_cardio_minutes > 0 && cardioMin >= m.target_cardio_minutes);
    let cardioXp = 0;
    if (fisicoAtivo) {
      cardioXp = Math.floor(cardioMin * 2);
      if (cardioOk) {
        cardioXp += 60;
        forc += 3;
      } else if (cardioMin > 0) forc += Math.min(2, Math.floor(cardioMin / 10));
    }
    let workoutXp = 0;
    if (fisicoAtivo && workout) {
      workoutXp += 60;
      forc += 3;
    }
    if (r?.stretching_done || r?.warmup_done) {
      forc += 1;
      cardioXp += 15;
    }
    xp += cardioXp + workoutXp;

    let aimXp = Math.floor(aimDia * 2.5) + aimQtd * 5;
    if (m.target_aim_minutes > 0 && aimDia >= m.target_aim_minutes) {
      aimXp += 80;
      agi += 5;
    } else if (aimDia > 0) agi += Math.min(4, Math.floor(aimDia / 15));
    if (r?.the_range_done && m.the_range_ativo !== false) {
      agi += 1;
      aimXp += 20;
    }
    let combatXp = Math.floor(efetivas * 25);
    if (metaJogo > 0 && efetivas >= metaJogo) {
      combatXp += 40;
      agi += 3;
    } else if (efetivas > 0) agi += Math.min(2, Math.floor(efetivas));
    xp += aimXp + combatXp;

    let vodXp = Math.floor(vod * 2.5);
    if (m.target_vod_minutes > 0 && vod >= m.target_vod_minutes) {
      vodXp += 50;
      per += 4;
    } else if (vod > 0) per += Math.min(3, Math.floor(vod / 10));
    xp += vodXp;

    let metasDia = 0;
    if (m.target_water_ml > 0 && water >= m.target_water_ml) metasDia++;
    if (fisicoAtivo && (ehDiaDeSemana(dia) ? cardioOk && workout : cardioOk)) metasDia++;
    if (m.target_aim_minutes > 0 && aimDia >= m.target_aim_minutes) metasDia++;
    if (metaJogo > 0 && efetivas >= metaJogo) metasDia++;
    if (m.target_vod_minutes > 0 && vod >= m.target_vod_minutes) metasDia++;
    // Dia cheio = todas as metas ativas menos uma (4 de 5 com tudo ligado)
    if (metasDia >= Math.max(1, metasAtivas - 1)) {
      dis += 4;
      seguidos++;
      streak = seguidos;
      xp += 150;
    } else seguidos = 0;
  }

  const [level, base, prox, pct, falta] = nivelDoXp(xp);
  const [rankNome, rankLetra, rankCor] = rankDoNivel(level);
  const attr = (code: string, name: string, bonus: number, color: string): RpgAttribute => ({
    code,
    name,
    value: 10 + bonus,
    base: 10,
    bonus,
    description: name,
    color,
  });

  const hoje = resumoDoDia(alvo);
  const cardioHojeOk =
    hoje.cardio_done || (m.target_cardio_minutes > 0 && hoje.cardio_minutes >= m.target_cardio_minutes);
  const questCardio: RpgDailyQuest = ehDiaDeSemana(alvo)
    ? {
        id: "quest_cardio",
        title: "Condicionamento Físico (Cardio + Musculação)",
        category: "Força",
        current: (cardioHojeOk ? 1 : 0) + (hoje.workout_done ? 1 : 0),
        target: 2,
        unit: "atividades",
        completed: cardioHojeOk && hoje.workout_done,
        xp_reward: 80,
        attribute_reward: "+5 FOR",
        icon: "Flame",
      }
    : {
        id: "quest_cardio",
        title: "Condicionamento Físico (Cardio - Fim de Semana)",
        category: "Força",
        current: cardioHojeOk ? Math.max(hoje.cardio_minutes, m.target_cardio_minutes) : hoje.cardio_minutes,
        target: m.target_cardio_minutes,
        unit: "min",
        completed: cardioHojeOk,
        xp_reward: 60,
        attribute_reward: "+4 FOR",
        icon: "Flame",
      };
  const efetivasHoje = hoje.effective_dms ?? 0;
  const quests: RpgDailyQuest[] = [
    {
      id: "quest_water",
      title: "Hidratação",
      category: "Vitalidade",
      current: hoje.water_ml,
      target: m.target_water_ml,
      unit: "ml",
      completed: m.target_water_ml > 0 && hoje.water_ml >= m.target_water_ml,
      xp_reward: 50,
      attribute_reward: "+3 VIT",
      icon: "Droplets",
    },
    ...(fisicoAtivo ? [questCardio] : []),
    {
      id: "quest_aim",
      title: "Treino Mecânico de Mira",
      category: "Agilidade",
      current: Math.round(hoje.total_aim_time * 10) / 10,
      target: m.target_aim_minutes,
      unit: "min",
      completed: m.target_aim_minutes > 0 && hoje.total_aim_time >= m.target_aim_minutes,
      xp_reward: 80,
      attribute_reward: "+5 AGI",
      icon: "Target",
    },
    {
      id: "quest_combat",
      title: "Prática Competitiva In-Game (DMs & Ranqueadas)",
      category: "Agilidade",
      current: efetivasHoje,
      target: metaJogo,
      unit: "partidas",
      completed: metaJogo > 0 && efetivasHoje >= metaJogo,
      xp_reward: 50,
      attribute_reward: "+3 AGI",
      icon: "Swords",
    },
    {
      id: "quest_vod",
      title: "Percepção & Aprendizado",
      category: "Percepção",
      current: Math.round(hoje.vod_review_minutes * 10) / 10,
      target: m.target_vod_minutes,
      unit: "min",
      completed: m.target_vod_minutes > 0 && hoje.vod_review_minutes >= m.target_vod_minutes,
      xp_reward: 50,
      attribute_reward: "+3 PER",
      icon: "BookOpen",
    },
  ].filter((q) => q.target > 0); // meta zerada no perfil = missão desligada
  const tudo = quests.every((q) => q.completed);
  const nome = m.rpg_player_name || "Atleta";
  const logs = [
    `[AUDITORIA] Atleta ${nome} ativo. Tier: ${rankLetra} (Nível ${level}).`,
    tudo
      ? "[AUDITORIA] [CONCLUÍDO] Todas as metas da rotina de hoje foram validadas!"
      : `[AUDITORIA] Restam ${quests.filter((q) => !q.completed).length} metas diárias para completar a rotina.`,
  ];

  return {
    player_name: nome,
    hunter_title: m.rpg_hunter_title || "",
    hunter_rank: rankNome,
    hunter_rank_letter: rankLetra,
    hunter_rank_color: rankCor,
    level,
    total_xp: xp,
    current_level_base_xp: base,
    next_level_xp: prox,
    xp_progress_percent: pct,
    xp_to_next_level: falta,
    system_start_date: inicio,
    days_active: Math.max(1, datas.length),
    current_streak: streak,
    attributes: {
      VIT: attr("VIT", "Vitalidade", vit, "#00f0ff"),
      FOR: attr("FOR", "Força", forc, "#f97316"),
      AGI: attr("AGI", "Agilidade", agi, "#a855f7"),
      PER: attr("PER", "Percepção", per, "#eab308"),
      DIS: attr("DIS", "Disciplina", dis, "#22c55e"),
    },
    daily_quests: quests,
    all_daily_quests_completed: tudo,
    daily_reward_claimed: tudo,
    recent_system_logs: logs,
  };
}

/* ─── Treino de força ────────────────────────────────── */

const TEMPLATES: WorkoutTemplate[] = [
  {
    workout_type: "Superior A",
    title: "Superior A — Foco Peitoral & Costas (Empurrar / Puxar)",
    exercises: [
      { exercise_name: "Supino Reto com Halteres", suggested_target: "Subir carga" },
      { exercise_name: "Remada Curvada com Halteres", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Desenvolvimento com Halteres", suggested_target: "Subir carga" },
      { exercise_name: "Puxada Alta / Barra Fixa", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Tríceps Francês / Corda", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Rosca Direta com Halteres", suggested_target: "Manter carga e subir reps" },
    ],
  },
  {
    workout_type: "Inferior A",
    title: "Inferior A — Foco Quadríceps & Panturrilhas",
    exercises: [
      { exercise_name: "Agachamento Goblet / Livre", suggested_target: "Subir carga" },
      { exercise_name: "Leg Press / Avanço", suggested_target: "Subir carga" },
      { exercise_name: "Cadeira Extensora", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Mesa Flexora", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Elevação de Panturrilha em Pé", suggested_target: "Manter carga e subir reps" },
    ],
  },
  {
    workout_type: "Core",
    title: "Core — Estabilidade, Lombar & Abdômen",
    exercises: [
      { exercise_name: "Prancha Isométrica", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Abdominal Infra / Elevação de Pernas", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Roda Abdominal / Crunch", suggested_target: "Subir carga" },
      { exercise_name: "Hiperextensão Lombar / Perdigueiro", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Prancha Lateral", suggested_target: "Manter carga e subir reps" },
    ],
  },
  {
    workout_type: "Superior B",
    title: "Superior B — Foco Ombros, Deltoides & Braços",
    exercises: [
      { exercise_name: "Supino Inclinado com Halteres", suggested_target: "Subir carga" },
      { exercise_name: "Remada Unilateral (Serrote)", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Elevação Lateral com Halteres", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Crucifixo Invertido / Face Pull", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Tríceps Testa com Halteres", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Rosca Martelo com Halteres", suggested_target: "Subir carga" },
    ],
  },
  {
    workout_type: "Inferior B",
    title: "Inferior B — Foco Posterior de Coxa & Glúteos",
    exercises: [
      { exercise_name: "Levantamento Terra RDL / Stiff", suggested_target: "Subir carga" },
      { exercise_name: "Afundo Búlgaro com Halteres", suggested_target: "Manter carga e subir reps" },
      { exercise_name: "Cadeira Flexora", suggested_target: "Subir carga" },
      { exercise_name: "Elevação Pélvica", suggested_target: "Subir carga" },
      { exercise_name: "Panturrilha Sentado / em Pé", suggested_target: "Manter carga e subir reps" },
    ],
  },
];

function comIds(t: { id: number; exercises: StrengthWorkoutExercise[] } & Record<string, unknown>): StrengthWorkout {
  return {
    ...(t as unknown as StrengthWorkout),
    exercises: t.exercises.map((e, i) => ({ ...e, id: t.id * 1000 + i + 1, workout_id: t.id })),
  };
}

export async function getStrengthWorkoutTemplates(): Promise<WorkoutTemplate[]> {
  return TEMPLATES;
}

export async function getStrengthWorkoutByDate(dateStr: string): Promise<StrengthWorkout | null> {
  const t = getDados().treino_forca.find((x) => x.date === dateStr);
  return t ? comIds(t as never) : null;
}

export async function saveStrengthWorkout(payload: StrengthWorkoutCreate): Promise<StrengthWorkout> {
  return alterar((d) => {
    const exercicios = payload.exercises.map((e, i) => ({
      exercise_name: e.exercise_name.trim(),
      order_index: e.order_index || i + 1,
      set1_weight_kg: e.set1_weight_kg ?? null,
      set1_reps: e.set1_reps ?? null,
      set1_rpe: e.set1_rpe ?? null,
      set2_weight_kg: e.set2_weight_kg ?? null,
      set2_reps: e.set2_reps ?? null,
      set2_rpe: e.set2_rpe ?? null,
      target_next_session: e.target_next_session ?? null,
      notes: e.notes ?? null,
    }));
    let t = d.treino_forca.find((x) => x.date === payload.date);
    if (!t) {
      t = {
        id: novoId(),
        date: payload.date,
        workout_type: payload.workout_type,
        notes: payload.notes ?? null,
        exercises: exercicios,
        created_at: agoraISO(),
        updated_at: agoraISO(),
      };
      d.treino_forca.push(t);
    } else {
      Object.assign(t, { workout_type: payload.workout_type, notes: payload.notes ?? null, exercises: exercicios, updated_at: agoraISO() });
    }
    const r = diaParaEditar(payload.date);
    r.workout_done = true;
    r.workout_notes = `[${payload.workout_type}] ${payload.notes || "Treino de força concluído."}`.trim();
    return comIds(t as never);
  });
}

export async function deleteStrengthWorkout(workoutId: number): Promise<{ success: boolean; message: string }> {
  alterar((d) => {
    const t = d.treino_forca.find((x) => x.id === workoutId) ?? erro("Treino não encontrado.");
    d.treino_forca = d.treino_forca.filter((x) => x.id !== workoutId);
    if (!d.treino_forca.some((x) => x.date === t.date)) {
      const r = d.diario.find((x) => x.date === t.date);
      if (r) {
        r.workout_done = false;
        r.workout_notes = null;
      }
    }
  });
  return { success: true, message: "Treino excluído com sucesso." };
}

export async function getStrengthWorkoutHistory(limit = 30): Promise<StrengthWorkout[]> {
  return [...getDados().treino_forca]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
    .map((t) => comIds(t as never));
}

function historicoExercicios(): ExerciseHistoryItem[] {
  return [...getDados().treino_forca]
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((w) =>
      w.exercises.map((e) => ({
        date: w.date,
        workout_type: w.workout_type,
        exercise_name: e.exercise_name,
        set1_weight_kg: e.set1_weight_kg,
        set1_reps: e.set1_reps,
        set1_rpe: e.set1_rpe,
        set2_weight_kg: e.set2_weight_kg,
        set2_reps: e.set2_reps,
        set2_rpe: e.set2_rpe,
        target_next_session: e.target_next_session,
        notes: e.notes ?? w.notes,
      })),
    );
}

export async function getExerciseHistory(exerciseName: string): Promise<ExerciseHistoryItem[]> {
  const alvo = exerciseName.trim().toLowerCase();
  return historicoExercicios().filter((e) => e.exercise_name.trim().toLowerCase() === alvo);
}

/** Nomes dos dias usados como `workout_type` (índice = Date.getDay(), 0 = domingo). */
export const DIAS_TREINO = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

/** Dia da semana (0 = domingo) de uma data AAAA-MM-DD. */
export function diaDaSemana(date: string): number {
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? 1 : d.getDay();
}

/** Dia da semana a que um treino pertence: o `workout_type` quando é um nome de dia,
 *  senão (registros antigos, ex.: "Superior A") o dia da semana da própria data. */
export function diaDoTreino(t: { date: string; workout_type: string }): number {
  const i = (DIAS_TREINO as readonly string[]).indexOf(t.workout_type);
  return i >= 0 ? i : diaDaSemana(t.date);
}

/** Último treino registrado para aquele dia da semana, antes da data informada. */
export async function getLastStrengthWorkoutForDay(dia: number, antesDe: string): Promise<StrengthWorkout | null> {
  const t = [...getDados().treino_forca]
    .filter((x) => x.date < antesDe && diaDoTreino(x) === dia)
    .sort((a, b) => b.date.localeCompare(a.date) || b.updated_at.localeCompare(a.updated_at))[0];
  return t ? comIds(t as never) : null;
}

export async function getLatestExerciseStats(): Promise<Record<string, ExerciseHistoryItem>> {
  const out: Record<string, ExerciseHistoryItem> = {};
  for (const e of historicoExercicios()) {
    const k = e.exercise_name.trim().toLowerCase();
    if (!(k in out)) out[k] = e;
  }
  return out;
}

/* ─── Anotações do dia (histórico) ───────────────────── */

export interface AnotacaoDia {
  /** Número do dia (AAAAMMDD), só para servir de chave na lista. */
  id: number;
  date: string;
  texto: string;
  vod_minutes: number;
}

export async function getAnotacoes(): Promise<AnotacaoDia[]> {
  return getDados()
    .diario.filter((r) => (r.vod_notes ?? "").trim())
    .map((r) => ({ id: Number(r.date.replace(/-/g, "")), date: r.date, texto: (r.vod_notes ?? "").trim(), vod_minutes: r.vod_review_minutes }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/* ─── Diário de Mentalidade ──────────────────────────── */

export async function getAllThoughtRecords(): Promise<ThoughtRecord[]> {
  return getThoughtRecords(Infinity);
}

export async function getThoughtRecords(limit = 5): Promise<ThoughtRecord[]> {
  return [...getDados().mentalidade]
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at) || b.id - a.id)
    .slice(0, limit);
}

export async function createThoughtRecord(payload: ThoughtRecordPayload): Promise<ThoughtRecord> {
  return alterar((d) => {
    const r = { id: novoId(), ...payload, created_at: agoraISO(), updated_at: agoraISO() };
    d.mentalidade.push(r);
    return r;
  });
}

export async function updateThoughtRecord(id: number, payload: ThoughtRecordPayload): Promise<ThoughtRecord> {
  return alterar((d) => {
    const r = d.mentalidade.find((x) => x.id === id) ?? erro("Registro não encontrado.");
    Object.assign(r, payload, { updated_at: agoraISO() });
    return r;
  });
}

export async function deleteThoughtRecord(id: number): Promise<{ success: boolean }> {
  alterar((d) => {
    d.mentalidade = d.mentalidade.filter((x) => x.id !== id);
  });
  return { success: true };
}

/* ─── Teste de Reação ────────────────────────────────── */

export async function getReactionHistory(days = 30, until?: string): Promise<ReactionHistory> {
  const fim = until ?? hojeISO();
  const ini = new Date(`${fim}T12:00:00`);
  ini.setDate(ini.getDate() - (days - 1));
  const inicio = hojeISO(ini);
  const sessoes = getDados()
    .reacao.filter((s) => s.date >= inicio && s.date <= fim)
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at) || b.id - a.id);
  const porDia = new Map<string, typeof sessoes>();
  for (const s of sessoes) porDia.set(s.date, [...(porDia.get(s.date) ?? []), s]);
  const dias: ReactionDayStats[] = [];
  for (const dia of [...porDia.keys()].sort()) {
    const todos = porDia.get(dia)!.flatMap((s) => s.attempts_ms ?? []);
    if (!todos.length) continue;
    dias.push({
      date: dia,
      sessions: porDia.get(dia)!.length,
      attempts: todos.length,
      avg_ms: Math.round((todos.reduce((a, b) => a + b, 0) / todos.length) * 10) / 10,
      best_ms: Math.min(...todos),
    });
  }
  return { days: dias, sessions: sessoes };
}

export async function createReactionSession(payload: {
  date: string;
  attempts_ms: number[];
  false_starts: number;
}): Promise<ReactionSession> {
  if (!payload.attempts_ms.length) erro("Sessão sem tentativas.");
  return alterar((d) => {
    const t = payload.attempts_ms;
    const s = {
      id: novoId(),
      date: payload.date,
      attempts_ms: t,
      avg_ms: Math.round((t.reduce((a, b) => a + b, 0) / t.length) * 10) / 10,
      best_ms: Math.min(...t),
      false_starts: payload.false_starts,
      created_at: agoraISO(),
    };
    d.reacao.push(s);
    return s;
  });
}

export async function deleteReactionSession(id: number): Promise<{ success: boolean }> {
  alterar((d) => {
    d.reacao = d.reacao.filter((x) => x.id !== id);
  });
  return { success: true };
}

