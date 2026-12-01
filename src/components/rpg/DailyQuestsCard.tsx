import {
  CheckCircle2,
  Circle,
  Sparkles,
  Droplets,
  Flame,
  Target,
  Swords,
  BookOpen,
  Gift,
  AlertTriangle,
  Plus
} from "lucide-react";
import type { RpgDailyQuest } from "@/api/client";

interface DailyQuestsCardProps {
  quests: RpgDailyQuest[];
  allCompleted: boolean;
  workoutDone?: boolean;
  onQuickAddWater?: () => void;
  onQuickToggleCardio?: () => void;
  onQuickToggleWorkout?: () => void;
  onOpenWorkoutModal?: () => void;
}

export default function DailyQuestsCard({
  quests,
  allCompleted,
  workoutDone,
  onQuickAddWater,
  onQuickToggleCardio,
  onQuickToggleWorkout,
  onOpenWorkoutModal
}: DailyQuestsCardProps) {
  const completedCount = quests.filter((q) => q.completed).length;
  const totalQuests = quests.length || 5;
  const progressPercent = Math.round((completedCount / totalQuests) * 100);

  const getQuestIcon = (iconName: string) => {
    switch (iconName) {
      case "Droplets":
        return Droplets;
      case "Flame":
        return Flame;
      case "Target":
        return Target;
      case "Swords":
        return Swords;
      case "BookOpen":
        return BookOpen;
      default:
        return Sparkles;
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-br from-card/95 via-card/90 to-background/95 p-5 md:p-6 shadow-2xl backdrop-blur-xl">
      {/* ── Top System Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-500/20 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 items-center rounded-md bg-rose-500/15 px-2.5 border border-rose-500/30 text-xs font-mono font-bold text-rose-400">
            <Sparkles className="mr-1.5 h-3.5 w-3.5 animate-pulse text-rose-300" />
            [AUDITORIA DIÁRIA DE ROTINA]
          </div>
          <span className="text-xs font-mono text-muted-foreground hidden sm:inline">
            Fiscalização de Meta
          </span>
        </div>

        {/* Completion Counter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-foreground">
            {completedCount}/{totalQuests} Concluídas
          </span>
          <span className="text-xs font-mono text-rose-400 font-bold">
            ({progressPercent}%)
          </span>
        </div>
      </div>

      {/* Title & Lore */}
      <div className="mt-4 mb-4">
        <h3 className="text-lg font-black tracking-tight text-foreground flex items-center gap-2">
          Protocolo: « Construção de Constância »
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          O registro diário de cada atividade constrói os insumos de validação do seu progresso e audita a sua disciplina.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/5 border border-rose-500/20 mb-5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-amber-700 transition-all duration-500 shadow-[0_0_12px_rgba(225,29,72,0.4)]"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Quests List */}
      <div className="space-y-2.5">
        {quests.map((quest) => {
          const IconComponent = getQuestIcon(quest.icon);
          const percent = quest.target > 0 ? Math.min(100, Math.round((quest.current / quest.target) * 100)) : 0;
          const rawPercent = quest.target > 0 ? Math.round((quest.current / quest.target) * 100) : 0;
          const isOverachieved = quest.target > 0 && quest.current > quest.target;
          const extraValue = isOverachieved ? Number((quest.current - quest.target).toFixed(1)) : 0;
          const extraPercent = isOverachieved ? rawPercent - 100 : 0;
          const baseWidth = isOverachieved ? (quest.target / quest.current) * 100 : Math.min(100, rawPercent);
          const extraWidth = isOverachieved ? (extraValue / quest.current) * 100 : 0;

          return (
            <div
              key={quest.id}
              className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-all duration-200 ${
                quest.completed
                  ? isOverachieved
                    ? "border-cyan-500/40 bg-cyan-950/15 shadow-[0_0_18px_rgba(6,182,212,0.1)]"
                    : "border-emerald-500/30 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.08)]"
                  : "border-white/10 bg-background/60 hover:border-rose-500/30 hover:bg-card"
              }`}
            >
              {/* Left Info */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    quest.completed
                      ? isOverachieved
                        ? "border-cyan-500/40 bg-cyan-500/20 text-cyan-400"
                        : "border-emerald-500/40 bg-emerald-500/20 text-emerald-400"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-400"
                  }`}
                >
                  <IconComponent className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold truncate ${quest.completed ? "text-emerald-300 line-through opacity-90" : "text-foreground"}`}>
                      {quest.title === "Aguí de Puí"
                        ? "Hidratação"
                        : quest.title.replace(" (Anotações & Leitura)", "")}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-white/10 bg-white/5 text-muted-foreground">
                      {quest.category}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted-foreground mt-0.5">
                    <span>
                      Progresso: <strong className="text-foreground">{quest.current}</strong> / {quest.target} {quest.unit}
                    </span>
                    {isOverachieved && (
                      <span className="text-cyan-400 font-bold">
                        (+{extraValue} {quest.unit} além da meta)
                      </span>
                    )}
                    <span className="text-muted-foreground/50">•</span>
                    <span className="text-rose-400 font-medium">+{quest.xp_reward} XP</span>
                    <span className="text-muted-foreground/50">•</span>
                    <span className="text-amber-400 font-medium">{quest.attribute_reward}</span>
                    {quest.id === "quest_combat" && (
                      <>
                        <span className="text-muted-foreground/50">•</span>
                        <span className="text-[10px] text-rose-300/80 font-semibold hidden md:inline">2 Comps = 1 DM</span>
                      </>
                    )}
                  </div>

                  {/* Micro Progress Bar with Overachievement */}
                  <div className="w-full bg-white/5 h-1.5 rounded-full mt-2 overflow-hidden flex relative max-w-sm">
                    <div
                      className={`h-full transition-all duration-500 relative ${
                        quest.completed ? "bg-emerald-500" : "bg-rose-500/80"
                      }`}
                      style={{ width: `${baseWidth}%` }}
                    >
                      {isOverachieved && (
                        <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-white shadow-[0_0_4px_#fff] z-10" />
                      )}
                    </div>
                    {isOverachieved && (
                      <div
                        className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-teal-300 h-full animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.4)]"
                        style={{ width: `${extraWidth}%` }}
                        title={`Excedente: +${extraValue} ${quest.unit} (+${extraPercent}%)`}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Right Status & Actions */}
              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                {/* Micro progress on mobile */}
                <div className="text-right sm:hidden">
                  <span className="text-xs font-mono font-bold text-rose-400">{rawPercent}%</span>
                </div>

                {/* Quick action buttons */}
                {quest.id === "quest_water" && onQuickAddWater && !quest.completed && (
                  <button
                    onClick={onQuickAddWater}
                    className="flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 active:scale-95 transition-all"
                  >
                    <Plus className="h-3 w-3" /> +250ml
                  </button>
                )}

                {quest.id === "quest_cardio" && !quest.completed && (
                  <div className="flex items-center gap-1.5">
                    {onOpenWorkoutModal ? (
                      <button
                        onClick={onOpenWorkoutModal}
                        className={`flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-1 rounded border transition-all active:scale-95 ${
                          workoutDone
                            ? "bg-purple-500/25 border-purple-500/50 text-purple-300"
                            : "bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20"
                        }`}
                        title="Abrir formulário e acompanhar cargas da musculação"
                      >
                        🏋️ {workoutDone ? "Musculação ✓" : "+ Treino Força"}
                      </button>
                    ) : onQuickToggleWorkout ? (
                      <button
                        onClick={onQuickToggleWorkout}
                        className={`flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-1 rounded border transition-all active:scale-95 ${
                          workoutDone
                            ? "bg-purple-500/25 border-purple-500/50 text-purple-300"
                            : "bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20"
                        }`}
                        title="Musculação concluída / pendente"
                      >
                        🏋️ {workoutDone ? "Musculação ✓" : "+ Musculação"}
                      </button>
                    ) : null}
                    {onQuickToggleCardio && (
                      <button
                        onClick={onQuickToggleCardio}
                        className="flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-1 rounded bg-orange-500/10 border border-orange-500/30 text-orange-400 hover:bg-orange-500/20 active:scale-95 transition-all"
                        title="Alternar conclusão de cardio (esteira)"
                      >
                        🏃 Esteira
                      </button>
                    )}
                  </div>
                )}

                {quest.completed ? (
                  <div className={`flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                    isOverachieved
                      ? "text-cyan-300 bg-cyan-500/15 border-cyan-500/40 shadow-[0_0_12px_rgba(34,211,238,0.25)]"
                      : "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
                  }`}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isOverachieved ? `CONCLUÍDO (+${extraValue}${quest.unit})` : "CONCLUÍDO"}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/30">
                    <Circle className="h-3.5 w-3.5" />
                    {percent}%
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Bottom Reward Box ── */}
      <div className="mt-5 rounded-xl border border-rose-500/20 bg-black/40 p-4">
        {allCompleted ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-yellow-400 text-black shadow-[0_0_20px_rgba(245,158,11,0.5)]">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-amber-300">
                  [AUDITORIA CONCLUÍDA: METAS 100% EXECUTADAS]
                </h4>
                <p className="text-xs text-muted-foreground">
                  Todos os 5 protocolos concluídos! Você consolidou <strong>+150 XP de Constância</strong> e atingiu o rendimento ideal.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              REIVINDICADO
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-muted-foreground">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Auditoria Diária Pendente
                </h4>
                <p className="text-xs text-muted-foreground">
                  Complete todos os 5 protocolos da rotina antes das 23:59 para consolidar seus insumos e auditar seu progresso.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-[11px] font-mono text-amber-400/90 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/30">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              Fiscalização da Rotina Pendente
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
