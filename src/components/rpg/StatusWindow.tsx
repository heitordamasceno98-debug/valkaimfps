import {
  Shield,
  Zap,
  Activity,
  Sparkles,
  Flame,
  Droplets,
  Target,
  BookOpen
} from "lucide-react";
import type { RpgStatusResponse } from "@/api/client";

interface StatusWindowProps {
  rpgData: RpgStatusResponse | null;
  isLoading?: boolean;
}

export default function StatusWindow({ rpgData, isLoading }: StatusWindowProps) {
  if (isLoading || !rpgData) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-background/90 p-6 shadow-2xl backdrop-blur-xl animate-pulse">
        <div className="h-6 w-48 rounded bg-cyan-500/20 mb-4" />
        <div className="h-20 w-full rounded bg-white/5 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  const {
    player_name,
    hunter_title,
    hunter_rank,
    hunter_rank_letter,
    hunter_rank_color,
    level,
    total_xp,
    current_level_base_xp,
    next_level_xp,
    xp_progress_percent,
    xp_to_next_level,
    system_start_date,
    days_active,
    current_streak,
    attributes
  } = rpgData;

  const statIcons: Record<string, any> = {
    VIT: Droplets,
    FOR: Flame,
    AGI: Target,
    PER: BookOpen,
    DIS: Shield
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-br from-card/95 via-card/90 to-background/95 p-4 sm:p-5 shadow-[0_0_40px_rgba(225,29,72,0.08)] backdrop-blur-xl">
      {/* ── Warm wine atmospheric corner glow ── */}
      <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-amber-900/15 blur-3xl pointer-events-none" />
      
      {/* Top Header / System Tag */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-500/20 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-7 items-center rounded-md bg-rose-500/10 px-2.5 border border-rose-500/30 text-xs font-mono font-bold uppercase tracking-wider text-rose-400 shadow-[0_0_12px_rgba(225,29,72,0.2)]">
            <Sparkles className="mr-1.5 h-3.5 w-3.5 animate-pulse text-rose-300" />
            [PAINEL DE EVOLUÇÃO & PROGRESSO]
          </div>
          <span className="text-xs font-mono text-rose-400/60 hidden sm:inline">
            MARCO ZERO: {system_start_date}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/30">
            <Flame className="h-3.5 w-3.5" />
            <span>STREAK: <strong>{current_streak} dias</strong></span>
          </div>
          <div className="text-muted-foreground hidden sm:inline">
            Jornada: <strong>{days_active}º dia</strong>
          </div>
        </div>
      </div>

      {/* Athlete Identity & Level Header */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
        {/* Rank Crest */}
        <div className="md:col-span-4 flex items-center gap-3.5">
          <div
            className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 shadow-[0_0_25px_rgba(225,29,72,0.2)] bg-background/80"
            style={{
              borderColor: hunter_rank_color,
              boxShadow: `0 0 25px ${hunter_rank_color}33`
            }}
          >
            <div className="text-center">
              <span className="block text-xl font-black tracking-tighter" style={{ color: hunter_rank_color }}>
                {hunter_rank_letter}
              </span>
              <span className="block text-[8px] font-mono tracking-widest text-muted-foreground uppercase">
                TIER
              </span>
            </div>
            {/* Rank corner badge */}
            <div
              className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shadow"
              style={{ backgroundColor: hunter_rank_color }}
            >
              ★
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg md:text-xl font-black tracking-tight text-foreground">
                {player_name}
              </h2>
            </div>
            {hunter_title && <div className="text-xs text-muted-foreground mt-0.5">Objetivo: {hunter_title}</div>}
            <div className="mt-1 flex items-center gap-2">
              <span
                className="inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold border"
                style={{
                  color: hunter_rank_color,
                  backgroundColor: `${hunter_rank_color}15`,
                  borderColor: `${hunter_rank_color}40`
                }}
              >
                {hunter_rank}
              </span>
            </div>
          </div>
        </div>

        {/* Level & XP Progression */}
        <div className="md:col-span-8 rounded-xl border border-white/10 bg-black/40 p-3 sm:p-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-rose-400">
                NÍVEL ATUAL
              </span>
              <span className="text-2xl md:text-3xl font-black text-foreground tracking-tight">
                {level}
              </span>
            </div>

            <div className="text-xs font-mono text-muted-foreground">
              XP Total: <span className="text-foreground font-bold">{total_xp.toLocaleString()}</span> XP
              <span className="mx-2 text-muted-foreground/50">|</span>
              Próximo Nível: <span className="text-rose-400 font-bold">{xp_to_next_level.toLocaleString()}</span> XP
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-white/5 border border-rose-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-amber-700 transition-all duration-500 shadow-[0_0_15px_rgba(225,29,72,0.5)]"
              style={{ width: `${xp_progress_percent}%` }}
            />
          </div>

          <div className="mt-1.5 flex justify-between text-[11px] font-mono text-muted-foreground">
            <span>{current_level_base_xp.toLocaleString()} XP</span>
            <span className="font-bold text-rose-300">{xp_progress_percent}% Concluído</span>
            <span>{next_level_xp.toLocaleString()} XP</span>
          </div>
        </div>
      </div>

      {/* ── Pilares de Rendimento ── */}
      <div className="mt-4 border-t border-white/10 pt-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-rose-400" />
            Pilares de Rendimento
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {Object.entries(attributes).map(([key, stat]) => {
            const Icon = statIcons[key] || Zap;
            const displayName = stat.name.split(" ")[0].replace(/[&,()]/g, "");

            return (
              <div
                key={key}
                className="group relative rounded-xl border border-white/10 bg-background/80 p-2.5 sm:p-3 transition-all duration-200 hover:border-rose-500/40 hover:bg-card"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] font-mono font-black tracking-wider px-1.5 py-0.5 rounded border"
                    style={{
                      color: stat.color,
                      backgroundColor: `${stat.color}15`,
                      borderColor: `${stat.color}30`
                    }}
                  >
                    {stat.code}
                  </span>
                  <Icon className="h-3.5 w-3.5 opacity-70 group-hover:opacity-100 transition-opacity" style={{ color: stat.color }} />
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                    {stat.value}
                  </span>
                  {stat.bonus > 0 && (
                    <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded">
                      +{stat.bonus}
                    </span>
                  )}
                </div>

                <p className="mt-0.5 text-xs font-bold text-muted-foreground truncate" title={stat.name}>
                  {displayName}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
