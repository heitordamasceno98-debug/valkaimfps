import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Zap, Maximize2, Minimize2, RotateCcw, Trash2, Loader2, Trophy } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import {
  getReactionHistory,
  createReactionSession,
  deleteReactionSession,
  type ReactionHistory,
} from "@/api/client";

const ATTEMPTS_PER_SESSION = 5;
const MIN_DELAY_MS = 1200;
const MAX_DELAY_MS = 3500;
const RESULT_PAUSE_MS = 1000;

type Phase = "idle" | "waiting" | "target" | "hit" | "early" | "done";

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shortDate(date: string): string {
  const [, m, d] = date.split("-");
  return `${d}/${m}`;
}

function avg(values: number[]): number {
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
}

/** Cor do tempo: verde rápido, âmbar médio, vermelho lento (referência humana ~200–270 ms). */
function msColor(ms: number): string {
  if (ms <= 200) return "text-emerald-400";
  if (ms <= 260) return "text-amber-300";
  return "text-rose-400";
}

/**
 * Teste de Reação estilo aim trainer: alvo preto com borda vermelha aparece no centro
 * depois de um atraso aleatório; o tempo vai do alvo aparecer até o clique.
 * Sessão = 5 tentativas, salva automaticamente e alimenta a evolução diária.
 */
export default function ReactionTestCard() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [attempts, setAttempts] = useState<number[]>([]);
  const [falseStarts, setFalseStarts] = useState(0);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [history, setHistory] = useState<ReactionHistory | null>(null);
  const [saving, setSaving] = useState(false);

  const targetRefs = useRef<{ small: HTMLDivElement | null; big: HTMLDivElement | null }>({ small: null, big: null });
  const shownAt = useRef<number>(0);
  const timer = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await getReactionHistory(30, todayStr()));
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadHistory();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [loadHistory]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const setTargetVisible = (visible: boolean) => {
    [targetRefs.current.small, targetRefs.current.big].forEach((el) => {
      if (!el) return;
      el.style.opacity = visible ? "1" : "0";
      el.style.transform = visible ? "translate(-50%, -50%) scale(1)" : "translate(-50%, -50%) scale(0.6)";
    });
  };

  const clearTimer = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };

  const armNextTarget = () => {
    clearTimer();
    setTargetVisible(false);
    phaseRef.current = "waiting";
    setPhase("waiting");
    const delay = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);
    timer.current = window.setTimeout(() => {
      // Mostra o alvo direto no DOM (sem esperar o React) e marca o tempo no mesmo frame
      requestAnimationFrame(() => {
        setTargetVisible(true);
        shownAt.current = performance.now();
        phaseRef.current = "target";
        setPhase("target");
      });
    }, delay);
  };

  const startSession = () => {
    setAttempts([]);
    setFalseStarts(0);
    setLastMs(null);
    armNextTarget();
  };

  const saveSession = async (final: number[], fs: number) => {
    setSaving(true);
    try {
      await createReactionSession({ date: todayStr(), attempts_ms: final, false_starts: fs });
      await loadHistory();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const current = phaseRef.current;

    if (current === "idle" || current === "done") {
      startSession();
      return;
    }

    if (current === "waiting") {
      clearTimer();
      phaseRef.current = "early";
      setFalseStarts((n) => n + 1);
      setPhase("early");
      timer.current = window.setTimeout(armNextTarget, RESULT_PAUSE_MS);
      return;
    }

    if (current === "target") {
      phaseRef.current = "hit";
      const ms = Math.round(e.timeStamp - shownAt.current);
      setTargetVisible(false);
      setLastMs(ms);
      const next = [...attempts, ms];
      setAttempts(next);
      if (next.length >= ATTEMPTS_PER_SESSION) {
        setPhase("done");
        saveSession(next, falseStarts);
      } else {
        setPhase("hit");
        timer.current = window.setTimeout(armNextTarget, RESULT_PAUSE_MS);
      }
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteReactionSession(id);
      await loadHistory();
    } catch (err) {
      console.error(err);
    }
  };

  const today = todayStr();
  const todaySessions = history?.sessions.filter((s) => s.date === today) ?? [];
  const todayStats = history?.days.find((d) => d.date === today);
  const chartData = (history?.days ?? []).slice(-14).map((d) => ({
    label: shortDate(d.date),
    media: d.avg_ms,
    melhor: d.best_ms,
  }));
  const allTimeBest = history?.days.length ? Math.min(...history.days.map((d) => d.best_ms)) : null;

  /* ── Arena (reaproveitada no painel e no modo gravação) ── */
  const renderArena = (big: boolean) => {
    const size = big ? 112 : 56;
    let label: React.ReactNode = null;
    if (phase === "idle") label = <span className="text-white/70">Clique para começar</span>;
    if (phase === "waiting") label = <span className="text-white/35">Aguarde o alvo…</span>;
    if (phase === "early") label = <span className="text-rose-400 font-bold">Cedo demais!</span>;
    if (phase === "hit" && lastMs !== null)
      label = (
        <span className={`font-mono font-black ${msColor(lastMs)} ${big ? "text-7xl" : "text-4xl"}`}>
          {lastMs}
          <span className={`${big ? "text-3xl" : "text-lg"} ml-1 text-white/50`}>ms</span>
        </span>
      );
    if (phase === "done")
      label = (
        <div className="flex flex-col items-center gap-1">
          <span className={`uppercase tracking-widest text-white/50 ${big ? "text-base" : "text-[10px]"}`}>
            Média da sessão
          </span>
          <span className={`font-mono font-black ${msColor(avg(attempts))} ${big ? "text-8xl" : "text-4xl"}`}>
            {avg(attempts)}
            <span className={`${big ? "text-3xl" : "text-lg"} ml-1 text-white/50`}>ms</span>
          </span>
          <span className={`text-white/60 ${big ? "text-lg" : "text-xs"}`}>
            melhor {Math.min(...attempts)} ms · clique para repetir
          </span>
        </div>
      );

    return (
      <div
        onPointerDown={handlePointerDown}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative w-full select-none overflow-hidden rounded-xl border border-white/10 cursor-crosshair touch-none ${
          big ? "h-full" : "h-56"
        } ${phase === "early" ? "bg-rose-950/60" : "bg-[#15181f]"}`}
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: big ? "64px 64px" : "28px 28px",
          backgroundPosition: "center center",
        }}
      >
        {/* Alvo: bola preta com borda vermelha */}
        <div
          ref={(el) => {
            targetRefs.current[big ? "big" : "small"] = el;
          }}
          className="absolute left-1/2 top-1/2 rounded-full bg-black pointer-events-none"
          style={{
            width: size,
            height: size,
            border: `${big ? 5 : 3}px solid #ef4444`,
            boxShadow: "0 0 18px rgba(239,68,68,0.45)",
            opacity: phase === "target" ? 1 : 0,
            transform: phase === "target" ? "translate(-50%, -50%) scale(1)" : "translate(-50%, -50%) scale(0.6)",
          }}
        />
        {label && (
          <div
            className={`absolute inset-x-0 flex justify-center pointer-events-none font-semibold ${big ? "text-2xl" : "text-sm"} ${
              phase === "hit" || phase === "done" ? "inset-y-0 items-center" : big ? "top-[18%]" : "top-5"
            }`}
          >
            {label}
          </div>
        )}
        {/* Contador de tentativas */}
        <div className={`absolute bottom-3 inset-x-0 flex justify-center gap-2 pointer-events-none`}>
          {Array.from({ length: ATTEMPTS_PER_SESSION }).map((_, i) => {
            const ms = attempts[i];
            return (
              <div
                key={i}
                className={`rounded-md border font-mono font-bold text-center ${
                  big ? "min-w-[84px] px-3 py-1.5 text-lg" : "min-w-[44px] px-1.5 py-0.5 text-[11px]"
                } ${ms !== undefined ? `border-white/15 bg-black/50 ${msColor(ms)}` : "border-white/10 text-white/25"}`}
              >
                {ms !== undefined ? ms : "—"}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section className="bg-card border border-border p-4 rounded-2xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <Zap className="w-5 h-5 text-rose-400" /> Teste de Reação
        </h3>
        <div className="flex items-center gap-1">
          {phase !== "idle" && (
            <button
              onClick={() => {
                clearTimer();
                setTargetVisible(false);
                setAttempts([]);
                setFalseStarts(0);
                setPhase("idle");
              }}
              className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              title="Reiniciar sessão"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setFullscreen(true)}
            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Modo gravação (tela cheia)"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!fullscreen && renderArena(false)}
      {fullscreen && (
        <div className="h-56 rounded-xl border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground">
          Em modo gravação
        </div>
      )}

      {/* Resumo de hoje */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-secondary/40 rounded-xl p-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Média hoje</div>
          <div className={`font-mono font-bold ${todayStats ? msColor(todayStats.avg_ms) : "text-muted-foreground"}`}>
            {todayStats ? `${Math.round(todayStats.avg_ms)}` : "—"}
            <span className="text-[10px] text-muted-foreground ml-0.5">ms</span>
          </div>
        </div>
        <div className="bg-secondary/40 rounded-xl p-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Melhor hoje</div>
          <div className={`font-mono font-bold ${todayStats ? msColor(todayStats.best_ms) : "text-muted-foreground"}`}>
            {todayStats ? `${Math.round(todayStats.best_ms)}` : "—"}
            <span className="text-[10px] text-muted-foreground ml-0.5">ms</span>
          </div>
        </div>
        <div className="bg-secondary/40 rounded-xl p-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Sessões</div>
          <div className="font-mono font-bold text-foreground">{todaySessions.length}</div>
        </div>
      </div>

      {/* Evolução diária */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="uppercase tracking-wider font-semibold">Evolução (média diária)</span>
          {allTimeBest !== null && (
            <span className="flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> recorde {Math.round(allTimeBest)} ms
            </span>
          )}
        </div>
        {chartData.length >= 2 ? (
          <div className="h-28">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#8b93a7" }} tickLine={false} axisLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: "#8b93a7" }}
                  tickLine={false}
                  axisLine={false}
                  domain={["dataMin - 15", "dataMax + 15"]}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: any, name: any) => [`${Math.round(Number(v))} ms`, name === "media" ? "Média" : "Melhor"]}
                />
                <Line type="monotone" dataKey="media" stroke="#f43f5e" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="melhor" stroke="#34d399" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2">
            Faça sessões em dias diferentes para ver a curva de evolução.
          </p>
        )}
      </div>

      {/* Sessões de hoje */}
      {todaySessions.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-2">
            Sessões de hoje {saving && <Loader2 className="w-3 h-3 animate-spin" />}
          </div>
          {todaySessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2 text-xs bg-secondary/30 rounded-lg px-2.5 py-1.5 group">
              <span className={`font-mono font-bold ${msColor(s.avg_ms)}`}>{Math.round(s.avg_ms)} ms</span>
              <span className="font-mono text-muted-foreground truncate">{s.attempts_ms.map((m) => Math.round(m)).join(" · ")}</span>
              <button
                onClick={() => handleDelete(s.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-rose-400 transition"
                title="Apagar sessão"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modo gravação: arena em tela cheia, limpa para captura */}
      {fullscreen &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-[#0b0e14] flex flex-col p-6 gap-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-white/80 font-semibold text-lg">
                <Zap className="w-6 h-6 text-rose-400" /> Teste de Reação
                <span className="text-white/40 font-normal text-sm ml-2">
                  {Math.min(attempts.length + (phase === "target" || phase === "waiting" ? 1 : 0), ATTEMPTS_PER_SESSION)}/
                  {ATTEMPTS_PER_SESSION}
                </span>
              </span>
              <button
                onClick={() => setFullscreen(false)}
                className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                title="Sair (Esc)"
              >
                <Minimize2 className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{renderArena(true)}</div>
          </div>,
          document.body
        )}
    </section>
  );
}
