import { useEffect, useState } from "react";
import { formatarSono } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  Moon,
  Crosshair,
  ShieldCheck,
  Swords,
  Dumbbell,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Grid3x3,
} from "lucide-react";
import { getDados } from "@/data/store";
import { getDailyHistory, type DailyHistoryPoint, type RpgStatusResponse } from "@/api/client";

/* ═══════════════════════════════════════════════════════
   Painel de Progresso — um "print" só com a evolução
   dos últimos 14 dias: KPIs do dia vs média, gráficos
   de sono / mira / disciplina e o mapa de consistência.
   ═══════════════════════════════════════════════════════ */

const HISTORY_DAYS = 14;
const SLEEP_TARGET = 8;
const DISCIPLINE_TARGET = 80;

// Uma cor por métrica (cada gráfico tem uma única série)
const COLOR = {
  discipline: "#e11d48",
  sleep: "#818cf8",
  aim: "#38bdf8",
  heat: "225, 29, 72",
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function shortLabel(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

interface ProgressSnapshotProps {
  selectedDate: string;
  rpgData: RpgStatusResponse | null;
  refreshKey: unknown;
  onSelectDate: (date: string) => void;
}

/* ─── Tooltip ─────────────────────────────────────────── */

function ChartTooltip({ active, payload, unit, format }: any) {
  if (!active || !payload?.length) return null;
  const point: DailyHistoryPoint & { label: string } = payload[0].payload;
  const value = payload[0].value;
  return (
    <div className="rounded-lg border border-border bg-card/95 px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-0.5">
        {WEEKDAYS[parseDate(point.date).getDay()]} {point.label}
      </p>
      <p className="font-bold text-foreground">
        {value === null || value === undefined ? "Não registrado" : `${format ? format(value) : value}${unit}`}
      </p>
      {format === undefined && unit === " min" && (
        <p className="text-muted-foreground mt-0.5">
          Kv {Math.round(point.kovaaks_time)} · Al {Math.round(point.aimlab_time)} · Ab {Math.round(point.aimbeast_time)}
        </p>
      )}
    </div>
  );
}

/* ─── KPI Tile ────────────────────────────────────────── */

interface KpiProps {
  icon: any;
  label: string;
  value: string;
  sub: string;
  delta: number | null;
  deltaUnit: string;
  progress: number; // 0..1 em relação à meta
  color: string;
  /** Formato próprio para a variação (ex.: sono em horas e minutos). */
  formatarDelta?: (d: number) => string;
}

function KpiTile({ icon: Icon, label, value, sub, delta, deltaUnit, progress, color, formatarDelta }: KpiProps) {
  const DeltaIcon = delta === null || Math.abs(delta) < 0.05 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3 flex flex-col gap-1.5 min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Icon className="w-3.5 h-3.5" style={{ color }} />
        {label}
      </div>
      <div className="text-2xl font-extrabold text-foreground leading-none tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground truncate">{sub}</div>
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, progress * 100)}%`, backgroundColor: color }} />
      </div>
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
        <DeltaIcon className="w-3 h-3" />
        {delta === null
          ? "sem base de comparação"
          : `${delta > 0 ? "+" : delta < 0 ? "−" : ""}${
              formatarDelta ? formatarDelta(Math.abs(delta)) : `${Math.abs(delta) < 10 ? Math.abs(delta).toFixed(1) : Math.round(Math.abs(delta))}${deltaUnit}`
            } vs média 7d`}
      </div>
    </div>
  );
}

/* ─── Chart Card ──────────────────────────────────────── */

function ChartCard({ icon: Icon, title, caption, color, children }: any) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3 min-w-0">
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5" style={{ color }} />
          {title}
        </h4>
        <span className="text-[10px] text-muted-foreground truncate">{caption}</span>
      </div>
      <div className="h-[140px]">{children}</div>
    </div>
  );
}

const axisProps = {
  tick: { fill: "hsl(var(--muted-foreground))", fontSize: 10 },
  axisLine: false,
  tickLine: false,
};

/* ─── Main Component ──────────────────────────────────── */

export default function ProgressSnapshot({ selectedDate, rpgData, refreshKey, onSelectDate }: ProgressSnapshotProps) {
  const [history, setHistory] = useState<DailyHistoryPoint[]>([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await getDailyHistory(selectedDate, HISTORY_DAYS);
        if (!cancelled) {
          setHistory(data);
          setLoadError(false);
        }
      } catch (err) {
        console.error("Erro ao carregar histórico do painel:", err);
        if (!cancelled) setLoadError(true);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedDate, refreshKey]);

  if (history.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-card p-6 text-sm text-muted-foreground">
        {loadError ? "Não foi possível carregar o histórico dos últimos dias." : "Carregando painel de progresso…"}
      </div>
    );
  }

  const data = history.map((p) => ({ ...p, label: shortLabel(p.date) }));
  const today = data[data.length - 1];
  const previous = data.slice(-8, -1).filter((p) => p.has_data);

  const deltaOf = (current: number | null, values: number[]) => {
    const avg = average(values);
    return current === null || avg === null ? null : current - avg;
  };

  const sleepPrev = previous.map((p) => p.sleep_hours).filter((v): v is number => v !== null);
  const sleepAvg7 = average(sleepPrev);
  const aimTarget = today.target_aim_time || 30;
  const dmTarget = today.target_partidas;
  const cardioTarget = today.target_cardio_minutes || 30;
  const physicalDone = (today.cardio_minutes >= cardioTarget ? 1 : 0) + (today.workout_done ? 1 : 0);
  const physicalTotal = today.workout_required ? 2 : 1;

  const daysWithData = data.filter((p) => p.has_data);
  const disciplineAvg14 = average(daysWithData.map((p) => p.discipline_score));
  const aimTotal14 = data.reduce((acc, p) => acc + p.total_aim_time, 0);
  const sleepAvg14 = average(data.map((p) => p.sleep_hours).filter((v): v is number => v !== null));

  // Linhas do mapa de consistência: fração 0..1 de cada protocolo por dia
  const todasLinhas: { label: string; value: (p: DailyHistoryPoint) => number | null; detail: (p: DailyHistoryPoint) => string }[] = [
    {
      label: "Sono ≥ 7h",
      value: (p) => (p.sleep_hours === null ? null : Math.min(1, p.sleep_hours / 7)),
      detail: (p) => (p.sleep_hours === null ? "sem registro" : formatarSono(p.sleep_hours)),
    },
    {
      label: "Alongamento",
      value: (p) => (p.stretching_done ? 1 : 0),
      detail: (p) => (p.stretching_done ? "feito" : "pendente"),
    },
    {
      label: "Físico",
      value: (p) =>
        ((p.cardio_minutes >= p.target_cardio_minutes ? 1 : p.cardio_minutes / (p.target_cardio_minutes || 30)) +
          (p.workout_done ? 1 : 0)) /
        (p.workout_required ? 2 : 1),
      detail: (p) => `cardio ${p.cardio_minutes}min${p.workout_done ? " + musculação" : ""}`,
    },
    {
      label: "Hidratação",
      value: (p) => Math.min(1, p.water_ml / (p.water_target_ml || 2000)),
      detail: (p) => `${(p.water_ml / 1000).toFixed(2)}L`,
    },
    {
      label: "Aquecimento RAMP",
      value: (p) => (p.warmup_done ? 1 : p.warmup_total ? p.warmup_completed / p.warmup_total : 0),
      detail: (p) => `${p.warmup_completed}/${p.warmup_total} cenários`,
    },
    {
      label: "Treino de mira",
      value: (p) => Math.min(1, p.total_aim_time / (p.target_aim_time || 30)),
      detail: (p) => `${Math.round(p.total_aim_time)}/${p.target_aim_time} min`,
    },
    {
      label: "The Range",
      value: (p) => (p.the_range_done ? 1 : 0),
      detail: (p) => (p.the_range_done ? "feito" : "pendente"),
    },
    {
      label: "DMs & Comp",
      value: (p) => (p.target_partidas > 0 ? Math.min(1, p.effective_dms / p.target_partidas) : null),
      detail: (p) => `${p.dms_played} DMs · ${p.comp_played} comps`,
    },
    {
      label: "Percepção (VOD)",
      value: (p) => Math.min(1, p.vod_review_minutes / (p.target_vod_minutes || 30)),
      detail: (p) => `${Math.round(p.vod_review_minutes)}/${p.target_vod_minutes} min`,
    },
  ];
  const metasPerfil = getDados().metas;
  const fisicoAtivo = metasPerfil.treino_fisico_ativo !== false;
  const heatRows = todasLinhas.filter(
    (linha) =>
      (linha.label !== "The Range" || metasPerfil.the_range_ativo !== false) && (linha.label !== "Físico" || fisicoAtivo),
  );

  const dayCols = `112px repeat(${data.length}, minmax(0, 1fr))`;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-br from-card/95 via-card/90 to-background/95 p-4 sm:p-5 space-y-4">
      {/* ── Cabeçalho: identidade + jornada ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {rpgData && (
            <div
              className="w-10 h-10 rounded-xl border-2 flex items-center justify-center text-lg font-black shrink-0"
              style={{ borderColor: rpgData.hunter_rank_color, color: rpgData.hunter_rank_color }}
            >
              {rpgData.hunter_rank_letter}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-foreground leading-tight">
              {rpgData && rpgData.player_name !== "Você" ? `Progresso de ${rpgData.player_name}` : "Seu progresso"}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {WEEKDAYS[parseDate(today.date).getDay()]} {shortLabel(today.date)}/{parseDate(today.date).getFullYear()} · últimos {HISTORY_DAYS} dias
            </p>
          </div>
        </div>
        {rpgData && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="px-2 py-1 rounded-md border border-border text-foreground">
              Nível <strong>{rpgData.level}</strong> · {rpgData.xp_progress_percent.toFixed(0)}%
            </span>
            <span className="px-2 py-1 rounded-md border border-amber-500/30 text-amber-300 flex items-center gap-1">
              <Flame className="w-3 h-3" /> Streak {rpgData.current_streak} dias
            </span>
            <span className="px-2 py-1 rounded-md border border-border text-foreground">Jornada: dia {rpgData.days_active}</span>
          </div>
        )}
      </div>

      {/* ── KPIs do dia vs média dos 7 dias anteriores ── */}
      <div className={`grid grid-cols-2 ${fisicoAtivo ? "md:grid-cols-5" : "md:grid-cols-4"} gap-3`}>
        <KpiTile
          icon={ShieldCheck}
          label="Disciplina"
          value={`${today.discipline_score}%`}
          sub={`meta ${DISCIPLINE_TARGET}% · média 14d ${disciplineAvg14 === null ? "–" : Math.round(disciplineAvg14) + "%"}`}
          delta={deltaOf(today.discipline_score, previous.map((p) => p.discipline_score))}
          deltaUnit=" pts"
          progress={today.discipline_score / 100}
          color={COLOR.discipline}
        />
        <KpiTile
          icon={Moon}
          label="Sono"
          value={today.sleep_hours === null ? "–" : formatarSono(today.sleep_hours)}
          sub={`meta ${formatarSono(SLEEP_TARGET)} · média 7d ${sleepAvg7 === null ? "–" : formatarSono(sleepAvg7)}`}
          delta={deltaOf(today.sleep_hours, sleepPrev)}
          deltaUnit="h"
          formatarDelta={(d) => (d < 1 ? `${Math.round(d * 60)}min` : formatarSono(d))}
          progress={(today.sleep_hours ?? 0) / SLEEP_TARGET}
          color={COLOR.sleep}
        />
        <KpiTile
          icon={Crosshair}
          label="Treino de mira"
          value={`${Math.round(today.total_aim_time)} min`}
          sub={`meta ${aimTarget} min · RAMP ${today.warmup_completed}/${today.warmup_total}`}
          delta={deltaOf(today.total_aim_time, previous.map((p) => p.total_aim_time))}
          deltaUnit=" min"
          progress={today.total_aim_time / aimTarget}
          color={COLOR.aim}
        />
        <KpiTile
          icon={Swords}
          label="DMs & Comp"
          value={`${today.effective_dms}`}
          sub={`${today.dms_played} DMs · ${today.comp_played} comps · meta ${dmTarget}`}
          delta={deltaOf(today.effective_dms, previous.map((p) => p.effective_dms))}
          deltaUnit=""
          progress={dmTarget > 0 ? today.effective_dms / dmTarget : 0}
          color="#f59e0b"
        />
        {fisicoAtivo && (
        <KpiTile
          icon={Dumbbell}
          label="Físico"
          value={`${physicalDone}/${physicalTotal}`}
          sub={`cardio ${today.cardio_minutes}/${cardioTarget} min${today.workout_required ? (today.workout_done ? " · musculação ✓" : " · musculação –") : ""}`}
          delta={deltaOf(today.cardio_minutes, previous.map((p) => p.cardio_minutes))}
          deltaUnit=" min"
          progress={physicalDone / physicalTotal}
          color="#22c55e"
        />
        )}
      </div>

      {/* ── Gráficos dos últimos dias ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <ChartCard
          icon={Moon}
          title="Sono"
          caption={`média ${sleepAvg14 === null ? "–" : formatarSono(sleepAvg14)} · linha = ${formatarSono(SLEEP_TARGET)}`}
          color={COLOR.sleep}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
              <XAxis dataKey="label" {...axisProps} interval={1} />
              <YAxis {...axisProps} domain={[0, 10]} ticks={[0, 4, 8]} />
              <Tooltip content={<ChartTooltip unit="" format={(v: number) => formatarSono(v)} />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <ReferenceLine y={SLEEP_TARGET} stroke={COLOR.sleep} strokeDasharray="4 3" strokeOpacity={0.6} />
              <Bar dataKey="sleep_hours" radius={[4, 4, 0, 0]} maxBarSize={18}>
                {data.map((p) => (
                  <Cell key={p.date} fill={COLOR.sleep} fillOpacity={(p.sleep_hours ?? 0) >= 7 ? 1 : 0.45} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          icon={Crosshair}
          title="Treino de mira (min)"
          caption={`${Math.round(aimTotal14)} min em 14d · linha = meta`}
          color={COLOR.aim}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
              <XAxis dataKey="label" {...axisProps} interval={1} />
              <YAxis {...axisProps} />
              <Tooltip content={<ChartTooltip unit=" min" />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <ReferenceLine y={aimTarget} stroke={COLOR.aim} strokeDasharray="4 3" strokeOpacity={0.6} />
              <Bar dataKey="total_aim_time" radius={[4, 4, 0, 0]} maxBarSize={18}>
                {data.map((p) => (
                  <Cell key={p.date} fill={COLOR.aim} fillOpacity={p.total_aim_time >= (p.target_aim_time || 30) ? 1 : 0.45} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          icon={ShieldCheck}
          title="Disciplina diária (%)"
          caption={`média ${disciplineAvg14 === null ? "–" : Math.round(disciplineAvg14) + "%"} · linha = ${DISCIPLINE_TARGET}%`}
          color={COLOR.discipline}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="disciplineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLOR.discipline} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={COLOR.discipline} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" {...axisProps} interval={1} />
              <YAxis {...axisProps} domain={[0, 100]} ticks={[0, 50, 100]} />
              <Tooltip content={<ChartTooltip unit="%" format={(v: number) => v} />} />
              <ReferenceLine y={DISCIPLINE_TARGET} stroke={COLOR.discipline} strokeDasharray="4 3" strokeOpacity={0.6} />
              <Area
                type="monotone"
                dataKey="discipline_score"
                stroke={COLOR.discipline}
                strokeWidth={2}
                fill="url(#disciplineFill)"
                dot={{ r: 2.5, fill: COLOR.discipline, strokeWidth: 0 }}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Mapa de consistência da rotina ── */}
      <div className="rounded-xl border border-border bg-background/40 p-3 overflow-x-auto">
        <div className="flex items-center justify-between gap-2 mb-2 min-w-[560px]">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Grid3x3 className="w-3.5 h-3.5 text-rose-400" />
            Consistência da rotina
          </h4>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            0%
            {[0.1, 0.4, 0.7, 1].map((v) => (
              <span key={v} className="w-3 h-3 rounded-sm" style={{ backgroundColor: `rgba(${COLOR.heat}, ${0.15 + 0.85 * v})` }} />
            ))}
            100% · clique num dia para abrir
          </div>
        </div>

        <div className="grid gap-[3px] min-w-[560px]" style={{ gridTemplateColumns: dayCols }}>
          <div />
          {data.map((p) => (
            <button
              key={p.date}
              onClick={() => onSelectDate(p.date)}
              className={`text-[10px] leading-tight text-center rounded-sm py-0.5 ${
                p.date === selectedDate ? "text-foreground font-bold bg-white/10" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {WEEKDAYS[parseDate(p.date).getDay()].charAt(0)}
              <br />
              {parseDate(p.date).getDate()}
            </button>
          ))}

          {heatRows.map((row) => (
            <div key={row.label} className="contents">
              <div className="text-[11px] text-muted-foreground truncate pr-2 flex items-center">{row.label}</div>
              {data.map((p) => {
                const v = row.value(p);
                const pct = v === null ? null : Math.max(0, Math.min(1, v));
                return (
                  <button
                    key={p.date}
                    onClick={() => onSelectDate(p.date)}
                    title={`${row.label} · ${shortLabel(p.date)}: ${row.detail(p)}`}
                    className={`h-[18px] rounded-[3px] ${p.date === selectedDate ? "ring-1 ring-foreground/60" : ""}`}
                    style={{
                      backgroundColor:
                        pct === null || pct === 0 ? "rgba(255,255,255,0.04)" : `rgba(${COLOR.heat}, ${0.15 + 0.85 * pct})`,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
