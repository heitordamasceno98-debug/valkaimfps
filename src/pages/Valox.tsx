import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, Crosshair, History, Target, Trash2, Trophy } from "lucide-react";
import Header from "@/components/layout/Header";
import { aoMudar, hojeISO } from "@/data/store";
import {
  excluirSessaoValox,
  historicoValox,
  ROTINAS_VALOX,
  salvarSessaoValox,
  MAPAS_VALOX,
  HABILIDADES_VALOX,
  type RoutineKey,
} from "@/data/valox";
import type { ValoxExerciseResult, ValoxTrainingSession } from "@/data/store";

type Aba = "rotina" | "registrar" | "historico" | "evolucao";

const fmt = (n: number) => Math.round(n).toLocaleString("pt-BR");
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
};

function mediana(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function resultadosPorExercicio(sessions: ValoxTrainingSession[]) {
  const grouped = new Map<string, {
    key: string;
    name: string;
    map: string;
    location: string;
    skill: string;
    entries: { date: string; id: number; value: number }[];
  }>();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      if (exercise.kind !== "score") continue;
      const nameKey = exercise.name.trim().toLocaleLowerCase("pt-BR");
      const map = session.map ?? "";
      const location = session.location ?? "";
      const skill = session.skill ?? "";
      const key = [nameKey, map, location, skill].join("|");
      const group = grouped.get(key) ?? { key, name: exercise.name, map, location, skill, entries: [] };
      group.entries.push({ date: session.date, id: session.id, value: exercise.value });
      grouped.set(key, group);
    }
  }
  return [...grouped.values()]
    .map((group) => {
      const entries = [...group.entries].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
      const recent = entries.slice(-5).map((entry) => entry.value);
      return {
        key: group.key,
        name: group.name,
        map: group.map,
        location: group.location,
        skill: group.skill,
        sessions: entries.length,
        latest: entries[entries.length - 1]?.value ?? 0,
        best: Math.max(...entries.map((entry) => entry.value)),
        median: mediana(recent),
      };
    })
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));
}

export default function Valox() {
  const [aba, setAba] = useState<Aba>("rotina");
  const [routine, setRoutine] = useState<RoutineKey>("M");
  const [date, setDate] = useState(hojeISO());
  const [energy, setEnergy] = useState("Normal");
  const [mapa, setMapa] = useState<string>("Treino livre");
  const [location, setLocation] = useState("");
  const [skill, setSkill] = useState<string>("Outro");
  const [duration, setDuration] = useState(String(ROTINAS_VALOX.M.minutes));
  const [scores, setScores] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState("");
  const [sessions, setSessions] = useState<ValoxTrainingSession[]>(() => historicoValox());

  useEffect(() => aoMudar(() => setSessions(historicoValox())), []);

  const selectedRoutine = ROTINAS_VALOX[routine];
  const evolution = useMemo(() => resultadosPorExercicio(sessions), [sessions]);
  const exercisesLogged = sessions.reduce((sum, session) => sum + session.exercises.length, 0);
  const totalMinutes = sessions.reduce((sum, session) => sum + (Number(session.duration) || 0), 0);

  const escolherRotina = (key: RoutineKey) => {
    setRoutine(key);
    setDuration(String(ROTINAS_VALOX[key].minutes));
    setScores({});
    setNotes("");
    setNotice("");
  };

  const abrirRegistro = (key: RoutineKey) => {
    escolherRotina(key);
    setAba("registrar");
  };

  const salvar = () => {
    const exercises: ValoxExerciseResult[] = selectedRoutine.exercises
      .filter((exercise) => exercise.trackScore !== false)
      .map((exercise) => {
        const raw = scores[exercise.name]?.trim();
        if (!raw) return null;
        const value = Number(raw.replace(",", "."));
        if (!Number.isFinite(value) || value < 0) return null;
        return { name: exercise.name, value, unit: "pontuação", kind: "score" } as ValoxExerciseResult;
      })
      .filter((value): value is ValoxExerciseResult => value !== null);

    if (!exercises.length) {
      setNotice("Informe pelo menos uma pontuação para registrar a sessão.");
      return;
    }

    salvarSessaoValox({
      date,
      type: routine,
      map: mapa === "Treino livre" ? "" : mapa,
      location,
      skill,
      duration: Math.max(0, Number(duration) || 0),
      energy,
      exercises,
      notes,
    });
    setScores({});
    setNotes("");
    setNotice("Sessão VALOX registrada.");
    setAba("historico");
  };

  const excluir = (session: ValoxTrainingSession) => {
    if (!window.confirm("Excluir esta sessão VALOX do histórico?")) return;
    excluirSessaoValox(session.id);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <Header title="Treinamento VALOX" subtitle="Rotinas, pontuações e evolução dos seus exercícios." />

      <div className="mx-auto w-full max-w-6xl space-y-5 p-4 pb-24 sm:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="h-4 w-4" /> Sessões</div>
            <div className="mt-2 text-2xl font-bold">{sessions.length}</div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Target className="h-4 w-4" /> Exercícios registrados</div>
            <div className="mt-2 text-2xl font-bold">{exercisesLogged}</div>
          </div>
          <div className="col-span-2 rounded-2xl border border-border bg-card p-4 sm:col-span-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="h-4 w-4" /> Tempo de treino acumulado</div>
            <div className="mt-2 text-2xl font-bold">{fmt(totalMinutes)} <span className="text-sm font-medium text-muted-foreground">min</span></div>
          </div>
        </div>

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
            <Check className="h-4 w-4 shrink-0 text-primary" /> {notice}
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto border-b border-border">
          {([
            ["rotina", "Rotinas A/B/C/M"],
            ["registrar", "Registrar sessão"],
            ["historico", "Histórico"],
            ["evolucao", "Evolução"],
          ] as [Aba, string][]).map(([key, label]) => (
            <button key={key} onClick={() => { setAba(key); setNotice(""); }}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${aba === key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              {label}
            </button>
          ))}
        </div>

        {aba === "rotina" && (
          <section className="space-y-4">
            <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm text-muted-foreground">
              As rotinas A/B/C continuam disponíveis. A rotina M é sua rotina personalizada de mira, com 38 minutos e 12 cenários. Registre as pontuações no VALOX para acompanhar a evolução.
            </div>
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
              {(["A", "B", "C", "M"] as RoutineKey[]).map((key) => {
                const item = ROTINAS_VALOX[key];
                return (
                  <article key={key} className="flex flex-col rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-primary">Rotina {key}</div>
                        <h2 className="mt-1 text-lg font-bold">{item.title}</h2>
                      </div>
                      <span className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold">{item.minutes} min</span>
                    </div>
                    <p className="mt-3 min-h-12 text-sm text-muted-foreground">{item.focus}</p>
                    <div className="my-4 space-y-3">
                      {item.exercises.map((exercise) => (
                        <div key={exercise.name} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2 last:border-0">
                          <span className="text-sm">{exercise.name}</span>
                          <span className="shrink-0 text-xs font-semibold text-muted-foreground">{exercise.minutes} min</span>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => abrirRegistro(key)} className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
                      <Crosshair className="h-4 w-4" /> Registrar rotina {key}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {aba === "registrar" && (
          <section className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex items-center gap-2"><Crosshair className="h-5 w-5 text-primary" /><h2 className="text-lg font-bold">Registrar rotina {routine} — {selectedRoutine.title}</h2></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">Data
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground" />
              </label>
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">Duração total (min)
                <input type="number" min="0" step="1" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground" />
              </label>
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">Energia
                <select value={energy} onChange={(e) => setEnergy(e.target.value)} className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground">
                  <option>Alta</option><option>Normal</option><option>Baixa</option><option>Cansado</option>
                </select>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">Mapa
                <select value={mapa} onChange={(e) => setMapa(e.target.value)} className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground">
                  {MAPAS_VALOX.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">Localização / posição
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex.: A Short, Heaven, Mid..." className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground" />
              </label>
              <label className="space-y-1 text-xs font-semibold text-muted-foreground">Habilidade
                <select value={skill} onChange={(e) => setSkill(e.target.value)} className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground">
                  {HABILIDADES_VALOX.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
            </div>
            <div className="space-y-3">
              <div><h3 className="font-semibold">Pontuação por exercício</h3><p className="text-xs text-muted-foreground">Informe a pontuação dos exercícios. Os blocos de Revisão aparecem no roteiro, mas são registrados nas anotações, sem pontuação.</p></div>
              {selectedRoutine.exercises.map((exercise) => exercise.trackScore === false ? (
                <div key={exercise.name} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-secondary/10 p-3">
                  <span className="text-sm font-medium">{exercise.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{exercise.minutes} min · sem pontuação</span>
                </div>
              ) : (
                <label key={exercise.name} className="flex flex-col gap-1 rounded-xl border border-border bg-secondary/20 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-medium">{exercise.name}<span className="ml-2 text-xs font-normal text-muted-foreground">{exercise.minutes} min</span></span>
                  <span className="flex items-center gap-2">
                    <input type="number" min="0" step="1" inputMode="numeric" placeholder="Pontuação" value={scores[exercise.name] ?? ""} onChange={(e) => setScores((old) => ({ ...old, [exercise.name]: e.target.value }))} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-right text-sm sm:w-40" />
                    <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
                  </span>
                </label>
              ))}
            </div>
            <label className="block space-y-1 text-xs font-semibold text-muted-foreground">Anotações da sessão
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: confirmei os alvos antes do tiro; ainda estou abrindo muitos ângulos juntos..." className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground" />
            </label>
            <div className="flex flex-wrap gap-2">
              {(["A", "B", "C"] as RoutineKey[]).map((key) => <button key={key} onClick={() => escolherRotina(key)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${routine === key ? "border-primary bg-primary/10 text-primary" : "border-border bg-secondary text-muted-foreground"}`}>Rotina {key}</button>)}
              <button onClick={salvar} className="ml-auto rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">Salvar sessão</button>
            </div>
          </section>
        )}

        {aba === "historico" && (
          <section className="space-y-3">
            {sessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-10 text-center">
                <History className="mx-auto h-8 w-8 text-muted-foreground" />
                <h2 className="mt-3 font-semibold">Nenhuma sessão registrada</h2>
                <p className="mt-1 text-sm text-muted-foreground">Importe seu backup ValoTrack em Dados e ajustes ou registre uma rotina A/B/C.</p>
              </div>
            ) : [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).map((session) => (
              <article key={session.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-primary"><CalendarDays className="h-3.5 w-3.5" /> {fmtDate(session.date)} · {session.type}</div>
                    <h3 className="mt-1 font-bold">{session.exercises.length} resultado(s) registrado(s)</h3>
                    <p className="text-xs text-muted-foreground">{session.duration} min · Energia: {session.energy}{session.map ? " · " + session.map : ""}{session.location ? " / " + session.location : ""}{session.skill ? " · " + session.skill : ""}{session.source_id?.startsWith("valox-extension:") ? " · Sincronizado do VALOX" : session.source_id ? " · Importado do ValoTrack" : ""}</p>
                  </div>
                  <button onClick={() => excluir(session)} title="Excluir sessão" className="rounded-lg p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {session.exercises.map((exercise, i) => (
                    <div key={`${exercise.name}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-secondary/30 px-3 py-2 text-sm">
                      <span>{exercise.name}</span>
                      <strong className="shrink-0 tabular-nums">{fmt(exercise.value)} {exercise.unit}</strong>
                    </div>
                  ))}
                </div>
                {session.ranked && session.ranked.played > 0 && <p className="mt-3 text-xs text-muted-foreground">Partidas após a sessão: {session.ranked.played} jogos · {session.ranked.wins} vitórias · ACS {session.ranked.acs ?? "—"} · K/D {session.ranked.kd ?? "—"} · HS {session.ranked.hs ?? "—"}% · RR {session.ranked.rr ?? "—"}</p>}
                {session.focus && <p className="mt-3 text-sm text-muted-foreground">Foco: {session.focus}</p>}
                {session.notes && <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-sm text-muted-foreground">{session.notes}</p>}
                {session.error && <p className="mt-2 text-xs text-rose-400">Erros anotados: {session.error}</p>}
              </article>
            ))}
          </section>
        )}

        {aba === "evolucao" && (
          <section className="space-y-3">
            <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm text-muted-foreground">
              Melhor pontuação, última pontuação e mediana das últimas cinco sessões com o mesmo nome de exercício. Cenários, dificuldades e tempos diferentes podem não ser comparáveis.
            </div>
            {evolution.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Registre ou importe pontuações para começar a ver sua evolução.</div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Exercício</th><th className="px-4 py-3 text-right">Sessões</th><th className="px-4 py-3 text-right">Última</th><th className="px-4 py-3 text-right">Recorde</th><th className="px-4 py-3 text-right">Mediana (5)</th></tr></thead>
                  <tbody>{evolution.map((item) => <tr key={item.key} className="border-t border-border"><td className="px-4 py-3 font-medium"><div>{item.name}</div><div className="mt-0.5 text-[11px] font-normal text-muted-foreground">{[item.map, item.location, item.skill].filter(Boolean).join(" · ") || "Contexto não informado"}</div></td><td className="px-4 py-3 text-right tabular-nums">{item.sessions}</td><td className="px-4 py-3 text-right tabular-nums">{fmt(item.latest)}</td><td className="px-4 py-3 text-right font-bold tabular-nums text-primary">{fmt(item.best)}</td><td className="px-4 py-3 text-right tabular-nums">{fmt(item.median)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
