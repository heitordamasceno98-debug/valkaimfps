import {
  alterar,
  getDados,
  novoId,
  type ValoxExerciseResult,
  type ValoxRankedSummary,
  type ValoxTrainingSession,
} from "./store";

export type RoutineKey = "A" | "B" | "C";

export const MAPAS_VALOX = ["Treino livre", "Ascent", "Split", "Haven", "Summit", "Lotus", "Abyss", "Corrode", "Bind", "Sunset"] as const;
export const HABILIDADES_VALOX = ["Pre-aim", "Angle holding", "Anti-flash", "Outro"] as const;

export const ROTINAS_VALOX: Record<RoutineKey, {
  title: string;
  focus: string;
  minutes: number;
  exercises: { name: string; minutes: number }[];
}> = {
  A: {
    title: "Precisão e primeiro tiro",
    focus: "Confirmar o alvo, parar antes do disparo e corrigir o counter-strafe.",
    minutes: 21,
    exercises: [
      { name: "Quick fine-tune", minutes: 5 },
      { name: "Accurate recognition", minutes: 5 },
      { name: "Move Counter-strafe Sheriff practice", minutes: 7 },
      { name: "Quick-paced target confirmation", minutes: 4 },
    ],
  },
  B: {
    title: "Duelos e ângulos",
    focus: "Isolar duelos, limpar um ângulo por vez e segurar o crosshair na altura correta.",
    minutes: 21,
    exercises: [
      { name: "Peek practice", minutes: 7 },
      { name: "Strafe Duel", minutes: 6 },
      { name: "Bot lateral segurando ângulo", minutes: 8 },
    ],
  },
  C: {
    title: "Mira dinâmica",
    focus: "Controlar flicks, tracking e transições sem perder a precisão.",
    minutes: 26,
    exercises: [
      { name: "Flick practice range", minutes: 7 },
      { name: "Smooth aim control", minutes: 6 },
      { name: "TRACKING / KOzzy Tracking practice", minutes: 6 },
      { name: "DESTINY bot duel V2 / Gun training combination v1", minutes: 7 },
    ],
  },
};

function numero(v: unknown): number | null {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  const n = Number(String(v).trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function texto(v: unknown): string {
  return v === null || v === undefined ? "" : String(v);
}

function normalizarExercicio(raw: Record<string, unknown>): ValoxExerciseResult | null {
  const name = texto(raw.name).trim();
  const value = numero(raw.value);
  if (!name || value === null) return null;
  const originalUnit = texto(raw.unit).trim().toLowerCase();
  if (originalUnit === "min" || originalUnit === "s") {
    return { name, value, unit: originalUnit, kind: "duration" };
  }
  // In this user's VALOX log, every drill result is stored as a score,
  // even when the previous tracker called it hits or clean repetitions.
  return { name, value, unit: "pontuação", kind: "score" };
}

function normalizarRanked(raw: unknown): ValoxRankedSummary | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  return {
    played: numero(r.played) ?? 0,
    wins: numero(r.wins) ?? 0,
    rr: numero(r.rr),
    acs: numero(r.acs),
    kd: numero(r.kd),
    hs: numero(r.hs),
    reviewed: Boolean(r.reviewed),
    tired: Boolean(r.tired),
  };
}

export function analisarBackupValoTrack(rawText: string): {
  sessions: number;
  exercises: number;
  dates: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("O arquivo não contém um JSON válido.");
  }
  if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as { sessions?: unknown }).sessions)) {
    throw new Error("Esse arquivo não parece ser um backup do ValoTrack (lista sessions não encontrada).");
  }
  const sessions = (parsed as { sessions: Record<string, unknown>[] }).sessions;
  return {
    sessions: sessions.length,
    exercises: sessions.reduce((total, session) =>
      total + (Array.isArray(session.exercises) ? session.exercises.length : 0), 0),
    dates: [...new Set(sessions.map((s) => texto(s.date)).filter(Boolean))].sort(),
  };
}

/** Importa sem apagar nada e ignora IDs de origem já presentes no ValkAim. */
export function importarBackupValoTrack(rawText: string): { adicionadas: number; ignoradas: number; exercicios: number } {
  const resumo = analisarBackupValoTrack(rawText);
  const parsed = JSON.parse(rawText) as { sessions: Record<string, unknown>[] };
  let adicionadas = 0;
  let ignoradas = 0;
  let exercicios = 0;

  alterar((d) => {
    const ids = new Set(d.valox_sessions.map((s) => s.source_id).filter(Boolean));
    for (const raw of parsed.sessions) {
      const sourceId = texto(raw.id) || null;
      if (sourceId && ids.has(sourceId)) {
        ignoradas++;
        continue;
      }
      const exercises = (Array.isArray(raw.exercises) ? raw.exercises : [])
        .map((item) => normalizarExercicio(item as Record<string, unknown>))
        .filter((item): item is ValoxExerciseResult => item !== null);
      const session: ValoxTrainingSession = {
        id: novoId(),
        source_id: sourceId,
        date: texto(raw.date),
        type: texto(raw.type) || "Treino",
        map: texto(raw.map) || null,
        location: texto(raw.location) || null,
        skill: texto(raw.skill) || null,
        duration: Math.max(0, numero(raw.duration) ?? 0),
        energy: texto(raw.energy) || "Não informado",
        exercises,
        ranked: normalizarRanked(raw.ranked),
        error: texto(raw.error),
        focus: texto(raw.focus),
        notes: texto(raw.notes),
      };
      d.valox_sessions.push(session);
      if (sourceId) ids.add(sourceId);
      adicionadas++;
      exercicios += exercises.length;
    }
  });

  return { adicionadas, ignoradas, exercicios };
}

export function salvarSessaoValox(input: {
  date: string;
  type: string;
  map?: string;
  location?: string;
  skill?: string;
  duration: number;
  energy: string;
  exercises: ValoxExerciseResult[];
  notes?: string;
}): ValoxTrainingSession {
  return alterar((d) => {
    const session: ValoxTrainingSession = {
      id: novoId(),
      date: input.date,
      type: input.type,
      map: input.map || null,
      location: input.location?.trim() || null,
      skill: input.skill || null,
      duration: Math.max(0, input.duration),
      energy: input.energy,
      exercises: input.exercises,
      ranked: null,
      error: "",
      focus: "",
      notes: input.notes?.trim() ?? "",
    };
    d.valox_sessions.push(session);
    return session;
  });
}

export function excluirSessaoValox(id: number): void {
  alterar((d) => {
    d.valox_sessions = d.valox_sessions.filter((s) => s.id !== id);
  });
}

export function historicoValox(): ValoxTrainingSession[] {
  return [...getDados().valox_sessions].sort((a, b) =>
    b.date.localeCompare(a.date) || b.id - a.id,
  );
}
