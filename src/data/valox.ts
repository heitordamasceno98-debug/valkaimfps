import {
  alterar,
  getDados,
  novoId,
  hojeISO,
  type ValoxExerciseResult,
  type ValoxRankedSummary,
  type ValoxTrainingSession,
} from "./store";

export type RoutineKey = "A" | "B" | "C" | "M";

export const MAPAS_VALOX = ["Treino livre", "Ascent", "Split", "Haven", "Summit", "Lotus", "Abyss", "Corrode", "Bind", "Sunset"] as const;
export const HABILIDADES_VALOX = ["Pre-aim", "Angle holding", "Anti-flash", "Outro"] as const;

export const ROTINAS_VALOX: Record<RoutineKey, {
  title: string;
  focus: string;
  minutes: number;
  exercises: { name: string; minutes: number; trackScore?: boolean }[];
}> = {
  A: {
    title: "Pré-mira e ângulos",
    focus: "Altura da mira, pré-mira e isolamento de ângulos.",
    minutes: 35,
    exercises: [
      { name: "Pre-Aim Bind", minutes: 9 },
      { name: "Pre-Aim Sunset", minutes: 9 },
      { name: "Peek practice", minutes: 9 },
      { name: "Quick fine-tune", minutes: 8 },
    ],
  },
  B: {
    title: "Reação e primeiro disparo",
    focus: "Antecipação, reação, primeiro disparo e controle dos duelos.",
    minutes: 35,
    exercises: [
      { name: "Pre-Aim Bind ou Sunset", minutes: 8 },
      { name: "Boaster — Angle Holding (Easy + Hard)", minutes: 11 },
      { name: "Quick-paced target confirmation", minutes: 8 },
      { name: "Strafe Duel", minutes: 8 },
    ],
  },
  C: {
    title: "Controle e duelos",
    focus: "Controle mecânico, precisão após o movimento, duelos e tracking contínuo.",
    minutes: 35,
    exercises: [
      { name: "Pre-Aim — outros mapas", minutes: 7 },
      { name: "Move Counter-strafe Sheriff practice", minutes: 6 },
      { name: "Accurate recognition", minutes: 5 },
      { name: "Fire in reposition!", minutes: 5 },
      { name: "DESTINY — Guangxi bot duel V2", minutes: 7 },
      { name: "TRACKING / KOzzy Tracking practice", minutes: 5 },
    ],
  },
  M: {
    title: "Mira completa",
    focus: "Precisão, microajuste, flick, confirmação do disparo, tracking, counter-strafe e reação em ângulos.",
    minutes: 38,
    exercises: [
      { name: "quick-aim-shoot", minutes: 3 },
      { name: "Basic Tracking Practice", minutes: 2 },
      { name: "Micro-Adjustment", minutes: 4 },
      { name: "3-Target Fast Micro-Adjust", minutes: 3 },
      { name: "One-Tap Headshot Line", minutes: 3 },
      { name: "Mid-Range Flick Training", minutes: 3 },
      { name: "2-Target Horizontal Flick", minutes: 2 },
      { name: "Crosshair Confirmation Drill", minutes: 3 },
      { name: "Moving Counter-Strafe Sheriff Drill", minutes: 5 },
      { name: "Strafe Together (Strafe Duel)", minutes: 3 },
      { name: "Bind – KOzzy Tracking", minutes: 3 },
      { name: "All-Around Angle Hold v1", minutes: 4 },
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

function nomeNormalizado(value: string): string {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function rotinaDoExercicio(name: string): RoutineKey | null {
  const normalized = nomeNormalizado(name);
  for (const key of ["A", "B", "C", "M"] as RoutineKey[]) {
    if (ROTINAS_VALOX[key].exercises.some((exercise) =>
      nomeNormalizado(exercise.name) === normalized
    )) return key;
  }
  return null;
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
  analisarBackupValoTrack(rawText);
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


/**
 * Recebe um resultado capturado pela extensão de navegador.
 * O source_id torna a importação idempotente: reabrir o ValkAim ou repetir a
 * mensagem da extensão não cria uma segunda sessão para o mesmo resultado.
 */
export function importarResultadoValoxAutomatico(raw: unknown): {
  status: "saved" | "duplicate" | "invalid";
  sessionId?: number;
  message: string;
} {
  if (!raw || typeof raw !== "object") {
    return { status: "invalid", message: "Resultado recebido em formato inválido." };
  }

  const payload = raw as Record<string, unknown>;
  const parsed = payload.parsed && typeof payload.parsed === "object"
    ? payload.parsed as Record<string, unknown>
    : {};
  const captureId = texto(payload.captureId).trim();
  const name = texto(parsed.name || parsed.exerciseName).trim();
  const value = numero(parsed.score);
  const normalizedName = nomeNormalizado(name);
  const genericNames = new Set([
    "valox", "exercicio", "exercicio valox", "exercise", "exercise valox",
    "name", "title", "exercise name", "drill name", "activity name",
    "workshop name", "scenario", "task", "run", "runs", "treino",
    "treinamento", "workshop", "activity", "history", "run history",
    "workshop summary", "summary", "sync", "result", "results",
    "resultado", "resultado valox", "aimlab", "leaderboard",
    "unknown", "undefined", "items", "records", "entries", "scores",
    "data", "list", "sessions", "tasks", "exercises"
  ]);
  const genericName = !normalizedName || genericNames.has(normalizedName) ||
    /^(exercicio|exercise)(?: valox)?$/.test(normalizedName);

  if (!captureId || !name || genericName || value === null || value < 0) {
    return {
      status: "invalid",
      message: genericName
        ? "Pontuação recebida, mas o nome real do exercício não foi identificado. O ValkAim não vai salvar com um título genérico."
        : "Não foi possível identificar exercício e pontuação.",
    };
  }

  const sourceId = "valox-extension:" + captureId;
  const routineKey = rotinaDoExercicio(name);
  const capturedAt = new Date(texto(payload.capturedAt));
  const date = Number.isNaN(capturedAt.getTime())
    ? hojeISO()
    : [
        capturedAt.getFullYear(),
        String(capturedAt.getMonth() + 1).padStart(2, "0"),
        String(capturedAt.getDate()).padStart(2, "0"),
      ].join("-");
  const durationMinutes = numero(parsed.durationMinutes);
  const durationSeconds = numero(parsed.durationSeconds);
  const duration = durationMinutes !== null
    ? Math.max(0, durationMinutes)
    : durationSeconds !== null
      ? Math.max(0, durationSeconds / 60)
      : 0;
  const metrics = parsed.metrics && typeof parsed.metrics === "object"
    ? parsed.metrics as Record<string, unknown>
    : {};
  const metricLine = (label: string, key: string, suffix: string) => {
    const metricValue = numero(metrics[key]);
    return metricValue === null ? "" : label + ": " + metricValue + suffix;
  };
  const captureNote = [
    "Resultado capturado automaticamente pela extensão ValkAim.",
    durationSeconds !== null ? "Tempo do exercício: " + durationSeconds + "s." : "",
    metricLine("Precisão", "accuracyPercent", "%"),
    metricLine("Tempo médio para eliminar", "averageTimeToKillMs", " ms"),
    metricLine("Precisão do primeiro tiro", "firstShotAccuracyPercent", "%"),
    metricLine("Flick overshoot", "flickOvershootPercent", "%"),
  ].filter(Boolean).join("\n");

  let sessionId: number | undefined;
  let status: "saved" | "duplicate" = "saved";
  let message = routineKey
    ? "Pontuação adicionada à Rotina " + routineKey + "."
    : "Resultado VALOX adicionado ao histórico.";

  alterar((d) => {
    const alreadySaved = d.valox_sessions.find((session) =>
      session.source_id === sourceId || (session.source_ids ?? []).includes(sourceId)
    );

    if (alreadySaved) {
      const hasGenericExercise = alreadySaved.exercises.some((exercise) =>
        genericNames.has(nomeNormalizado(exercise.name))
      );
      if (hasGenericExercise) {
        alreadySaved.exercises = alreadySaved.exercises.map((exercise) =>
          genericNames.has(nomeNormalizado(exercise.name))
            ? { name, value, unit: "pontuação", kind: "score" }
            : exercise
        );
        if (routineKey) {
          alreadySaved.type = routineKey;
          const plannedMinutes = ROTINAS_VALOX[routineKey].exercises
            .filter((exercise) => alreadySaved.exercises.some((item) =>
              nomeNormalizado(item.name) === nomeNormalizado(exercise.name)
            ))
            .reduce((sum, exercise) => sum + exercise.minutes, 0);
          alreadySaved.duration = Math.max(alreadySaved.duration, plannedMinutes);
        }
        status = "duplicate";
        message = "Nome corrigido e associado à Rotina " + (routineKey || "VALOX") + ".";
      } else {
        status = "duplicate";
        message = "Esse resultado já estava no histórico.";
      }
      sessionId = alreadySaved.id;
      return;
    }

    // Exact exercise-name matches are grouped into the corresponding routine
    // session on the same date. This also allows a VALOX result to complete
    // the matching score field in a manually-created routine session.
    const routineSession = routineKey
      ? d.valox_sessions
          .filter((session) => session.date === date && session.type === routineKey)
          .sort((a, b) => b.id - a.id)[0]
      : undefined;

    if (routineSession && routineKey) {
      const exerciseIndex = routineSession.exercises.findIndex((exercise) =>
        nomeNormalizado(exercise.name) === normalizedName
      );
      const result: ValoxExerciseResult = {
        name,
        value,
        unit: "pontuação",
        kind: "score",
      };
      if (exerciseIndex >= 0) routineSession.exercises[exerciseIndex] = result;
      else routineSession.exercises.push(result);

      const ids = new Set([
        ...(routineSession.source_ids ?? []),
        ...(routineSession.source_id ? [routineSession.source_id] : []),
        sourceId,
      ]);
      routineSession.source_ids = [...ids];
      routineSession.source_id = routineSession.source_id || sourceId;
      routineSession.map = routineSession.map || texto(parsed.map).trim() || null;
      routineSession.location = routineSession.location || texto(parsed.location).trim() || null;
      routineSession.skill = routineSession.skill || texto(parsed.skill).trim() || null;
      const loggedNames = new Set(routineSession.exercises.map((exercise) => nomeNormalizado(exercise.name)));
      const plannedMinutes = ROTINAS_VALOX[routineKey].exercises
        .filter((exercise) => loggedNames.has(nomeNormalizado(exercise.name)))
        .reduce((sum, exercise) => sum + exercise.minutes, 0);
      routineSession.duration = Math.max(routineSession.duration, plannedMinutes, duration);
      if (captureNote && !routineSession.notes.includes(captureNote)) {
        routineSession.notes = [routineSession.notes, captureNote].filter(Boolean).join("\n\n");
      }
      sessionId = routineSession.id;
      return;
    }

    const plannedMinutes = routineKey
      ? ROTINAS_VALOX[routineKey].exercises.find((exercise) =>
          nomeNormalizado(exercise.name) === normalizedName
        )?.minutes ?? 0
      : 0;
    const novo: ValoxTrainingSession = {
      id: novoId(),
      source_id: sourceId,
      source_ids: [sourceId],
      date,
      type: routineKey || "VALOX automático",
      map: texto(parsed.map).trim() || null,
      location: texto(parsed.location).trim() || null,
      skill: texto(parsed.skill).trim() || null,
      duration: Math.max(plannedMinutes, Number(duration.toFixed(2))),
      energy: "Não informado",
      exercises: [{
        name,
        value,
        unit: "pontuação",
        kind: "score",
      }],
      ranked: null,
      error: "",
      focus: "",
      notes: captureNote,
    };
    d.valox_sessions.push(novo);
    sessionId = novo.id;
  });

  return { status, sessionId, message };
}
