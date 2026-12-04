import { useState, useEffect } from "react";
import { formatarSono, horasDeSono } from "@/lib/utils";
import { Link } from "react-router-dom";
import { 
  CheckCircle2, 
  Circle, 
  Target, 
  Crosshair, 
  Flame, 
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Droplets,
  Moon,
  Zap,
  BookOpen,
  RotateCcw,
  Activity,
  Dumbbell,
  RefreshCw,
  Loader2
} from "lucide-react";
import { 
  getDailySummary, 
  addDailyWater, 
  updateDailyHabits,
  addValorantMatch,
  removeLastValorantMatch,
  resetWarmupScenarios,
  getRpgStatus,
  type DailySummary, 
  type RpgStatusResponse
} from "@/api/client";
import {
  playWaterDropSound,
  playWaterPourSound,
  playTactilePop,
  playResetSound,
  playGoalAchievedSound,
  playLevelUpSound
} from "@/lib/soundEffects";
import { getDados } from "@/data/store";
import { configHenrik, sincronizarHenrik } from "@/data/henrikdev";
import StatusWindow from "@/components/rpg/StatusWindow";
import DailyQuestsCard from "@/components/rpg/DailyQuestsCard";
import StretchingRoutineCard from "@/components/daily/StretchingRoutineCard";
import WorkoutLogModal from "@/components/daily/WorkoutLogModal";
import ProgressSnapshot from "@/components/daily/ProgressSnapshot";
import ThoughtRecordCard from "@/components/daily/ThoughtRecordCard";
import ReactionTestCard from "@/components/daily/ReactionTestCard";

function formatDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function Dashboard() {
  const now = new Date();
  const todayStr = formatDateStr(now);
  
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const isToday = selectedDate === todayStr;
  const fisicoAtivo = getDados().metas.treino_fisico_ativo !== false;
  
  const [summary, setSummary] = useState<DailySummary>({
    date: selectedDate,
    is_weekday: now.getDay() !== 0 && now.getDay() !== 6,
    workout_required: now.getDay() !== 0 && now.getDay() !== 6,
    warmup_done: false,
    warmup_scenarios: [],
    stretching_done: false,
    water_ml: 0,
    water_target_ml: 3000,
    sleep_hours: null,
    energy_level: null,
    cardio_done: false,
    cardio_minutes: 0,
    cardio_type: "Esteira",
    target_cardio_minutes: 30,
    workout_done: false,
    valox_time: 0,
    kovaaks_time: 0,
    aimlab_time: 0,
    aimbeast_time: 0,
    total_aim_time: 0,
    target_aim_time: 60,
    the_range_done: false,
    dms_played: 0,
    target_dms: 4,
    comp_played: 0,
    target_comp_matches: 3,
    vod_review_minutes: 0,
    target_vod_minutes: 30,
    vod_notes: "",
    wasted_time_minutes: 0,
    wasted_time_notes: "",
    discipline_score: 0
  });

  const [vodNotesInput, setVodNotesInput] = useState("");

  // ── Solo Leveling RPG State ──
  const [rpgData, setRpgData] = useState<RpgStatusResponse | null>(null);
  const [isRpgLoading, setIsRpgLoading] = useState<boolean>(true);
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState<boolean>(false);

  // Navigation helpers
  const goToPreviousDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const prev = new Date(y, m - 1, d);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(formatDateStr(prev));
  };

  const goToNextDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const next = new Date(y, m - 1, d);
    next.setDate(next.getDate() + 1);
    if (next <= now) {
      setSelectedDate(formatDateStr(next));
    }
  };

  const goToToday = () => {
    setSelectedDate(todayStr);
  };

  const fetchRpgStatus = async () => {
    try {
      setIsRpgLoading(true);
      const data = await getRpgStatus(selectedDate);
      if (rpgData && data.level > rpgData.level) {
        playLevelUpSound();
      }
      setRpgData(data);
    } catch (err) {
      console.error("Erro ao buscar status RPG:", err);
    } finally {
      setIsRpgLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const data = await getDailySummary(selectedDate);
      // Se a lista de cenários de aquecimento vier vazia por qualquer motivo, auto-recupera
      if (!data.warmup_scenarios || data.warmup_scenarios.length === 0) {
        try {
          await resetWarmupScenarios();
          const refreshed = await getDailySummary(selectedDate);
          setSummary(refreshed);
          setVodNotesInput(refreshed.vod_notes || "");
          return;
        } catch (recoverErr) {
          console.warn("Falha na auto-recuperação de cenários RAMP:", recoverErr);
        }
      }
      setSummary(data);
      setVodNotesInput(data.vod_notes || "");
    } catch (err) {
      console.error("Erro ao buscar resumo diário:", err);
    }
  };

  const handleRestoreWarmupScenarios = async () => {
    try {
      playTactilePop();
      await resetWarmupScenarios();
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao restaurar cenários:", err);
      alert("Erro ao restaurar cenários padrão de aquecimento.");
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchRpgStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  // Water handlers with synthesized fluid sounds
  const handleAddWater = async (amount: number) => {
    // Sound feedback
    if (amount >= 500) {
      playWaterPourSound();
    } else {
      playWaterDropSound();
    }

    // Check if hitting target
    const prevWater = summary.water_ml;
    const target = summary.water_target_ml || 2500;
    if (prevWater < target && prevWater + amount >= target) {
      setTimeout(() => playGoalAchievedSound(), 300);
    }

    try {
      await addDailyWater(selectedDate, amount);
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao adicionar água:", err);
    }
  };

  const handleResetWater = async () => {
    if (!confirm("Deseja zerar o contador de água de hoje?")) return;
    playResetSound();
    try {
      await updateDailyHabits(selectedDate, { water_ml: 0 });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao resetar água:", err);
    }
  };

  // Habit toggles
  const handleToggleHabit = async (habitKey: 'warmup_done' | 'stretching_done' | 'the_range_done' | 'workout_done') => {
    playTactilePop();
    const newVal = !summary[habitKey];
    setSummary(prev => ({ ...prev, [habitKey]: newVal }));
    if (newVal && (habitKey === 'workout_done' || habitKey === 'the_range_done')) {
      playGoalAchievedSound();
    }
    try {
      await updateDailyHabits(selectedDate, { [habitKey]: newVal });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao atualizar hábito:", err);
    }
  };

  // Cardio / Treino Físico (Esteira) handlers
  const handleToggleCardio = async () => {
    playTactilePop();
    const newVal = !summary.cardio_done;
    setSummary(prev => ({ ...prev, cardio_done: newVal }));
    if (newVal) playGoalAchievedSound();
    try {
      await updateDailyHabits(selectedDate, { cardio_done: newVal });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao atualizar cardio:", err);
    }
  };

  const handleAddCardio = async (minutes: number) => {
    playTactilePop();
    const current = summary.cardio_minutes || 0;
    const target = summary.target_cardio_minutes || 30;
    const newVal = current + minutes;
    if (current < target && newVal >= target) {
      setTimeout(() => playGoalAchievedSound(), 250);
    }
    try {
      await updateDailyHabits(selectedDate, { 
        cardio_minutes: newVal,
        cardio_done: newVal >= target ? true : summary.cardio_done
      });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao adicionar cardio:", err);
    }
  };

  const handleResetCardio = async () => {
    if (!confirm("Deseja zerar o tempo de cardio/esteira de hoje?")) return;
    playResetSound();
    try {
      await updateDailyHabits(selectedDate, { cardio_minutes: 0, cardio_done: false });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao resetar cardio:", err);
    }
  };

  // Aim time additions (Aimlab / Aimbeast)
  const handleAddAimTime = async (type: 'aimlab_time_minutes' | 'aimbeast_time_minutes', minutes: number) => {
    playTactilePop();
    // Soma ao tempo lançado à mão; as runs importadas já entram no total por conta própria.
    const current = type === 'aimlab_time_minutes'
      ? (summary.aimlab_manual_minutes ?? 0)
      : (summary.aimbeast_manual_minutes ?? 0);
    const newVal = current + minutes;
    try {
      await updateDailyHabits(selectedDate, { [type]: newVal });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao adicionar tempo de mira:", err);
    }
  };

  // VOD time additions
  const handleAddVodTime = async (minutes: number) => {
    playTactilePop();
    const newVal = summary.vod_review_minutes + minutes;
    try {
      await updateDailyHabits(selectedDate, { vod_review_minutes: newVal });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao adicionar tempo de VOD:", err);
    }
  };

  const handleSaveVodNotes = async () => {
    try {
      await updateDailyHabits(selectedDate, { vod_notes: vodNotesInput });
      await fetchSummary();
      alert("Anotações salvas com sucesso no banco de dados!");
    } catch (err) {
      console.error("Erro ao salvar anotações de VOD:", err);
    }
  };

  const handleRegisterReading = async () => {
    if (!vodNotesInput.trim()) {
      alert("Por favor, digite no campo abaixo o que você leu (livro, artigo ou tema) para registrar a leitura!");
      return;
    }
    try {
      // Registra a leitura atribuindo 30 minutos de estudo/aprendizado para o dia (sem gravar o texto no banco)
      const newMinutes = Math.max(summary.vod_review_minutes || 0, 30);
      await updateDailyHabits(selectedDate, { vod_review_minutes: newMinutes });
      await fetchSummary();
      await fetchRpgStatus();
      playGoalAchievedSound();
      alert("📖 Leitura registrada com sucesso! +30m de aprendizado contabilizados no Sistema. (O texto não foi gravado no banco de anotações conforme solicitado).");
    } catch (err) {
      console.error("Erro ao registrar leitura:", err);
    }
  };

  const handleSetSleep = async (hours: number) => {
    try {
      playTactilePop();
      setSummary(prev => ({ ...prev, sleep_hours: hours }));
      await updateDailyHabits(selectedDate, { sleep_hours: hours });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao salvar horas de sono:", err);
    }
  };

  // Partidas registradas à mão (+1 / −1)
  const handleMatch = async (type: 'DM' | 'Comp', delta: 1 | -1) => {
    try {
      if (delta > 0) {
        playTactilePop();
        await addValorantMatch(selectedDate, type);
      } else {
        await removeLastValorantMatch(selectedDate, type);
      }
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      console.error("Erro ao registrar partida:", err);
    }
  };

  // Sincronizar DMs e ranqueadas pela HenrikDev (só aparece com chave salva nos Ajustes)
  const temChaveHenrik = !!configHenrik()?.chave;
  const [sincronizandoPartidas, setSincronizandoPartidas] = useState(false);
  const [avisoSync, setAvisoSync] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const handleSyncPartidas = async () => {
    setSincronizandoPartidas(true);
    setAvisoSync(null);
    try {
      const r = await sincronizarHenrik();
      const entraram = r.novas + r.completadas;
      setAvisoSync({
        tipo: "ok",
        texto: entraram
          ? `${entraram} partida(s) sincronizada(s)${r.completadas ? `, ${r.completadas} lançada(s) à mão completada(s)` : ""}.`
          : "Nenhuma partida nova. Tudo em dia.",
      });
      await fetchSummary();
      await fetchRpgStatus();
    } catch (err) {
      setAvisoSync({ tipo: "erro", texto: err instanceof Error ? err.message : String(err) });
    } finally {
      setSincronizandoPartidas(false);
    }
  };

  // Helper for discipline color badge
  const getDisciplineBadge = (score: number) => {
    if (score >= 85) return { label: "Dia excelente 🔥", bg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" };
    if (score >= 65) return { label: "Bom ritmo ⚡", bg: "bg-blue-500/20 text-blue-400 border-blue-500/30" };
    if (score >= 40) return { label: "Em Progresso 📈", bg: "bg-amber-500/20 text-amber-400 border-amber-500/30" };
    return { label: "Abaixo da Meta 🛑", bg: "bg-red-500/20 text-red-400 border-red-500/30" };
  };

  const discBadge = getDisciplineBadge(summary.discipline_score);
  const waterPercent = Math.min(100, Math.round((summary.water_ml / (summary.water_target_ml || 3000)) * 100));

  // Treino VALOX Total & Excedente
  const targetAim = summary.target_aim_time || 60;
  const totalAim = Math.round(summary.total_aim_time);
  const rawAimPercent = targetAim > 0 ? Math.round((totalAim / targetAim) * 100) : 0;
  const isAimOverachieved = totalAim > targetAim;
  const extraAimMinutes = isAimOverachieved ? totalAim - targetAim : 0;
  const extraAimPercent = isAimOverachieved ? rawAimPercent - 100 : 0;
  const aimBaseWidth = isAimOverachieved ? (targetAim / totalAim) * 100 : Math.min(100, rawAimPercent);
  const aimExtraWidth = isAimOverachieved ? (extraAimMinutes / totalAim) * 100 : 0;

  // DMs & Gameplay Diária & Excedente
  // DM e competitiva contam igual; a meta é a soma das duas definidas no perfil
  const targetDms = summary.target_partidas ?? (summary.target_dms + summary.target_comp_matches);
  const effectiveDms = summary.dms_played + summary.comp_played;
  const rawDmPercent = targetDms > 0 ? Math.round((effectiveDms / targetDms) * 100) : 0;
  const isDmOverachieved = targetDms > 0 && effectiveDms > targetDms;
  const extraDms = isDmOverachieved ? Number((effectiveDms - targetDms).toFixed(1)) : 0;
  const extraDmPercent = isDmOverachieved ? rawDmPercent - 100 : 0;
  const dmBaseWidth = isDmOverachieved ? (targetDms / effectiveDms) * 100 : Math.min(100, rawDmPercent);
  const dmExtraWidth = isDmOverachieved ? (extraDms / effectiveDms) * 100 : 0;

  // Meta 0 no perfil = não acompanha aquele tipo; o contador só aparece se já houver partida no dia
  const mostrarDm = summary.target_dms > 0 || summary.dms_played > 0 || summary.target_comp_matches === 0;
  const mostrarComp = summary.target_comp_matches > 0 || summary.comp_played > 0 || summary.target_dms === 0;

  const vodPercent = Math.min(100, Math.round((summary.vod_review_minutes / (summary.target_vod_minutes || 30)) * 100));
  const targetPhysical = summary.target_cardio_minutes || 30;

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* ── Date Navigation & Status Bar ─────────────────────────────── */}
      <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-4 max-w-6xl">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPreviousDay}
            className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-secondary-foreground transition-colors"
            title="Dia anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <button
            onClick={goToNextDay}
            disabled={isToday}
            className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-secondary-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Próximo dia"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <input
            type="date"
            value={selectedDate}
            max={todayStr}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="bg-secondary text-secondary-foreground border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
          />

          {!isToday && (
            <button
              onClick={goToToday}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
            >
              <CalendarDays className="w-4 h-4" />
              Hoje
            </button>
          )}

          {!isToday && (
            <span className="text-xs bg-amber-500/20 text-amber-400 px-2.5 py-1 rounded-full font-bold">
              Histórico
            </span>
          )}
        </div>

        {/* Global Discipline Score Pill */}
        <div className="flex items-center gap-3 bg-card border border-border px-4 py-2 rounded-xl">
          <div className="flex flex-col items-end">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Disciplina Diária</span>
            <span className="text-lg font-bold text-foreground">{summary.discipline_score}%</span>
          </div>
          <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${discBadge.bg}`}>
            {discBadge.label}
          </div>
        </div>
      </div>

      <div className="p-6 flex flex-col 2xl:flex-row 2xl:items-start gap-6">

      {/* ── Painel lateral: Teste de Reação (à direita em telas largas) ── */}
      <aside className="w-full 2xl:w-[360px] 2xl:shrink-0 2xl:order-last 2xl:sticky 2xl:top-4">
        <ReactionTestCard />
      </aside>

      <div className="flex-1 min-w-0 max-w-6xl space-y-6">

        {/* ── Painel de Progresso: evolução dos últimos dias num print só ── */}
        <ProgressSnapshot
          selectedDate={selectedDate}
          rpgData={rpgData}
          refreshKey={summary}
          onSelectDate={setSelectedDate}
        />

        {/* ── Solo Leveling RPG System: Status Window & Daily Quests ── */}
        <StatusWindow rpgData={rpgData} isLoading={isRpgLoading} />

        {rpgData && (
          <DailyQuestsCard
            quests={rpgData.daily_quests}
            allCompleted={rpgData.all_daily_quests_completed}
            workoutDone={summary.workout_done}
            onQuickAddWater={() => handleAddWater(250)}
            onQuickToggleCardio={handleToggleCardio}
            onQuickToggleWorkout={() => handleToggleHabit('workout_done')}
            onOpenWorkoutModal={() => setIsWorkoutModalOpen(true)}
          />
        )}

        {/* ── Importar treinos do KovaaK's ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-xs">
          <span className="text-rose-300">
            Registre seus treinos e pontuações do VALOX no histórico dedicado.
          </span>
          <Link to="/valox" className="font-bold text-rose-400 hover:underline">
            Abrir treinamento VALOX →
          </Link>
        </div>

        {/* ── Overview Grid: 3 Core Pillars ─────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Hidratação */}
          <div className="bg-card border border-border p-4 rounded-2xl flex flex-col justify-between space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-rose-400" /> Hidratação
              </span>
              <span className="text-xs font-bold text-rose-400">{waterPercent}%</span>
            </div>
            <div>
              <div className="text-xl font-bold text-foreground">
                {(summary.water_ml / 1000).toFixed(2)}L <span className="text-xs text-muted-foreground font-normal">/ {(summary.water_target_ml / 1000).toFixed(1)}L</span>
              </div>
              <div className="w-full bg-secondary h-2 rounded-full mt-2 overflow-hidden">
                <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${waterPercent}%` }} />
              </div>
            </div>
            {isToday && (
              <div className="flex gap-2 pt-1">
                <button onClick={() => handleAddWater(250)} className="flex-1 py-1.5 text-xs font-semibold bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors">
                  +250ml
                </button>
                <button onClick={() => handleAddWater(500)} className="flex-1 py-1.5 text-xs font-semibold bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors">
                  +500ml
                </button>
                <button onClick={handleResetWater} className="p-1.5 text-muted-foreground hover:text-rose-400 rounded-lg transition-colors" title="Resetar água">
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Treino de Mira Total */}
          <div className={`bg-card border p-4 rounded-2xl flex flex-col justify-between space-y-3 transition-all ${
            isAimOverachieved ? 'border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.08)]' : 'border-border'
          }`}>
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1.5">
                <Target className="w-4 h-4 text-blue-400" /> Treino de Mira
              </span>
              {isAimOverachieved ? (
                <span className="text-xs font-bold font-mono text-cyan-400 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
                  <span>{rawAimPercent}%</span>
                  <span className="text-[10px] text-cyan-300 font-semibold">(+{extraAimPercent}% 🔥)</span>
                </span>
              ) : (
                <span className="text-xs font-bold text-blue-400 font-mono">{rawAimPercent}%</span>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-bold text-foreground">
                  {totalAim} min <span className="text-xs text-muted-foreground font-normal">/ {targetAim} min</span>
                </div>
                {isAimOverachieved && (
                  <span className="text-xs font-bold font-mono text-cyan-400 flex items-center gap-1">
                    +{extraAimMinutes}m além da meta
                  </span>
                )}
              </div>

              {/* Barra de Progresso com Excedente */}
              <div className="w-full bg-secondary h-2.5 rounded-full mt-2 overflow-hidden flex relative">
                {/* Segmento Meta (Base) */}
                <div
                  className="bg-blue-500 h-full transition-all duration-500 relative"
                  style={{ width: `${aimBaseWidth}%` }}
                >
                  {isAimOverachieved && (
                    <div 
                      className="absolute right-0 top-0 bottom-0 w-0.5 bg-white shadow-[0_0_6px_#fff] z-10" 
                      title={`Meta diária: ${targetAim} min (100%)`}
                    />
                  )}
                </div>

                {/* Segmento Excedente (Overdrive) */}
                {isAimOverachieved && (
                  <div
                    className="bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 h-full transition-all duration-500 shadow-[0_0_10px_rgba(34,211,238,0.5)] animate-pulse"
                    style={{ width: `${aimExtraWidth}%` }}
                    title={`Excedente: +${extraAimMinutes} min (+${extraAimPercent}%)`}
                  />
                )}
              </div>

              {/* Sub-legenda de Meta vs Excedente */}
              {isAimOverachieved ? (
                <div className="flex justify-between items-center text-[10px] font-mono text-muted-foreground mt-1.5 pt-0.5">
                  <span className="text-blue-400/90 font-medium">Meta: {targetAim}m (100% ✓)</span>
                  <span className="text-cyan-400 font-bold">+{extraAimMinutes}m extra (+{extraAimPercent}%)</span>
                </div>
              ) : null}
            </div>

            <div className="text-[11px] text-muted-foreground flex justify-between pt-1 border-t border-border/40">
              <span>VALOX: {Math.round(summary.valox_time)}m</span>
            </div>
          </div>

          {/* Partidas no jogo: DM e competitiva contam igual */}
          <div className={`bg-card border p-4 rounded-2xl flex flex-col justify-between space-y-3 transition-all ${
            isDmOverachieved ? 'border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.08)]' : 'border-border'
          }`}>
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1.5">
                <Crosshair className="w-4 h-4 text-rose-400" /> DMs & Combate
              </span>
              {isDmOverachieved ? (
                <span className="text-xs font-bold font-mono text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
                  <span>{rawDmPercent}%</span>
                  <span className="text-[10px] text-amber-300 font-semibold">(+{extraDmPercent}% 🔥)</span>
                </span>
              ) : (
                <span className="text-xs font-bold text-rose-400 font-mono">{rawDmPercent}%</span>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-bold text-foreground">
                  {effectiveDms} <span className="text-xs text-muted-foreground font-normal">/ {targetDms} partidas</span>
                </div>
                {isDmOverachieved && (
                  <span className="text-xs font-bold font-mono text-amber-400 flex items-center gap-1">
                    +{extraDms} partida{extraDms > 1 ? 's' : ''} além da meta
                  </span>
                )}
              </div>

              {/* Barra de Progresso com Excedente */}
              <div className="w-full bg-secondary h-2.5 rounded-full mt-2 overflow-hidden flex relative">
                {/* Segmento Meta (Base) */}
                <div
                  className="bg-rose-500 h-full transition-all duration-500 relative"
                  style={{ width: `${dmBaseWidth}%` }}
                >
                  {isDmOverachieved && (
                    <div 
                      className="absolute right-0 top-0 bottom-0 w-0.5 bg-white shadow-[0_0_6px_#fff] z-10" 
                      title={`Meta diária: ${targetDms} partidas (100%)`}
                    />
                  )}
                </div>

                {/* Segmento Excedente (Overdrive) */}
                {isDmOverachieved && (
                  <div
                    className="bg-gradient-to-r from-rose-400 via-pink-400 to-amber-400 h-full transition-all duration-500 shadow-[0_0_10px_rgba(251,113,133,0.5)] animate-pulse"
                    style={{ width: `${dmExtraWidth}%` }}
                    title={`Excedente: +${extraDms} DMs (+${extraDmPercent}%)`}
                  />
                )}
              </div>

              {/* Sub-legenda de Meta vs Excedente */}
              {isDmOverachieved ? (
                <div className="flex justify-between items-center text-[10px] font-mono text-muted-foreground mt-1.5 pt-0.5">
                  <span className="text-rose-400/90 font-medium">Meta: {targetDms} partidas (100% ✓)</span>
                  <span className="text-amber-400 font-bold">+{extraDms} DMs extra (+{extraDmPercent}%)</span>
                </div>
              ) : null}
            </div>

            <div className="text-[11px] text-muted-foreground flex justify-between pt-1 border-t border-border/40">
              <span>DMs: {summary.dms_played} / {summary.target_dms}</span>
              <span>Comps: {summary.comp_played} / {summary.target_comp_matches}</span>
            </div>
          </div>

        </div>

        {/* ── Section: Fisiologia, Sono & Disposição ──────────────────── */}
        <section className="bg-card border border-border p-5 rounded-2xl space-y-4">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" /> Corpo & Descanso
          </h3>
          {/* Alongamento & Fisioterapia (Linha Superior Completa) */}
          <StretchingRoutineCard
            isDone={summary.stretching_done}
            isToday={isToday}
            selectedDate={selectedDate}
            onToggle={() => isToday && handleToggleHabit('stretching_done')}
          />

          {/* Sono e Treino Físico (Linha Inferior em 2 Colunas; só Sono quando o treino físico está desligado no perfil) */}
          <div className={`grid grid-cols-1 gap-4 ${fisicoAtivo ? "md:grid-cols-2" : ""}`}>
            
            {/* Sono */}
            <div className="p-4 rounded-xl border border-border bg-secondary/40 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">Sono & Descanso</div>
                    <div className="text-xs text-muted-foreground">Recuperação da noite anterior</div>
                  </div>
                </div>
                {summary.sleep_hours && summary.sleep_hours > 0 ? (
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                    summary.sleep_hours >= 7.5 ? 'bg-indigo-500/20 text-indigo-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {summary.sleep_hours >= 8 ? 'Excelente 🌙' : summary.sleep_hours >= 7 ? 'Bom' : 'Abaixo da meta'}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-muted-foreground">Tempo dormido:</span>
                {isToday ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max="16"
                      inputMode="numeric"
                      aria-label="Horas de sono"
                      value={summary.sleep_hours ? Math.floor(Math.round(summary.sleep_hours * 60) / 60) : ""}
                      placeholder="8"
                      onChange={(e) => {
                        const h = Math.max(0, Math.min(16, parseInt(e.target.value) || 0));
                        const m = Math.round((summary.sleep_hours ?? 0) * 60) % 60;
                        handleSetSleep(horasDeSono(h, m));
                      }}
                      className="w-14 bg-card border border-border rounded-lg px-2 py-1 text-sm text-center font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <span className="text-xs font-mono text-muted-foreground">h</span>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      step="5"
                      inputMode="numeric"
                      aria-label="Minutos de sono"
                      value={summary.sleep_hours ? Math.round(summary.sleep_hours * 60) % 60 : ""}
                      placeholder="0"
                      onChange={(e) => {
                        const m = Math.max(0, Math.min(59, parseInt(e.target.value) || 0));
                        const h = Math.floor(Math.round((summary.sleep_hours ?? 0) * 60) / 60);
                        handleSetSleep(horasDeSono(h, m));
                      }}
                      className="w-14 bg-card border border-border rounded-lg px-2 py-1 text-sm text-center font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <span className="text-xs font-mono text-muted-foreground">min</span>
                  </div>
                ) : (
                  <span className="text-sm font-bold text-foreground font-mono">{formatarSono(summary.sleep_hours)}</span>
                )}
              </div>

              {isToday ? (
                <div className="flex items-center gap-1.5 pt-2 border-t border-border/40">
                  <span className="text-[10px] text-muted-foreground font-mono">Atalhos:</span>
                  {[6.5, 7.0, 7.5, 8.0, 8.5].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => handleSetSleep(h)}
                      className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-colors ${
                        summary.sleep_hours === h 
                          ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40' 
                          : 'bg-card/60 hover:bg-secondary text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {formatarSono(h)}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-[10px] text-muted-foreground font-mono pt-1">
                  Meta diária ideal: 8h
                </div>
              )}
            </div>

            {/* Treino Físico: Cardio Diário & Musculação Seg-Sex (some quando desligado no perfil) */}
            {fisicoAtivo && (
            <div className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
              (summary.is_weekday ? (summary.cardio_done && summary.workout_done) : summary.cardio_done)
                ? 'bg-emerald-500/10 border-emerald-500/30' 
                : 'bg-secondary/40 border-border'
            }`}>
              <div className="flex items-center justify-between">
                <div 
                  onClick={() => isToday && handleToggleCardio()} 
                  className="flex items-center gap-2 cursor-pointer group"
                  title="Clique para alternar status concluído/pendente do cardio"
                >
                  <div className={summary.cardio_done ? "text-emerald-400" : "text-muted-foreground/40 group-hover:text-emerald-400/80 transition-colors"}>
                    {summary.cardio_done ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Condicionamento Físico</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {summary.is_weekday ? "Meta Seg a Sex: Cardio + Musculação" : "Fim de Semana: Apenas Cardio"}
                    </div>
                  </div>
                </div>

                <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                  (summary.is_weekday ? (summary.cardio_done && summary.workout_done) : summary.cardio_done)
                    ? 'bg-emerald-500/20 text-emerald-400' 
                    : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {(summary.is_weekday ? (summary.cardio_done && summary.workout_done) : summary.cardio_done)
                    ? "Meta Batida ✅" 
                    : summary.is_weekday 
                      ? (summary.cardio_done || summary.workout_done ? "1/2 Feito (50%)" : "Pendente (0/2)") 
                      : "Cardio Pendente"}
                </span>
              </div>

              {/* Status Cardio (Esteira) */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-mono flex items-center gap-1">
                    🏃 Cardio (Esteira): <strong className="text-foreground">{summary.cardio_minutes || 0}m</strong> / {targetPhysical}m
                  </span>
                  <span className={`text-[10px] font-bold font-mono ${summary.cardio_done || (summary.cardio_minutes || 0) >= targetPhysical ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                    {summary.cardio_done || (summary.cardio_minutes || 0) >= targetPhysical ? "Concluído ✓" : "Em andamento"}
                  </span>
                </div>
                <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.round(((summary.cardio_minutes || 0) / targetPhysical) * 100))}%` }} 
                  />
                </div>
              </div>

              {/* Status Musculação */}
              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsWorkoutModalOpen(true)}
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-bold transition-all flex items-center justify-between text-left group ${
                    summary.workout_done
                      ? "bg-purple-500/20 border-purple-500/40 text-purple-200 hover:bg-purple-500/30"
                      : summary.is_weekday
                        ? "bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30 text-purple-300 animate-pulse"
                        : "bg-secondary/70 hover:bg-purple-500/10 border-border text-muted-foreground hover:text-purple-300"
                  }`}
                  title="Abrir registro de treino de musculação e acompanhamento de cargas"
                >
                  <div className="flex items-center gap-2 truncate">
                    <Dumbbell className="w-4 h-4 text-purple-400 shrink-0" />
                    <div className="truncate">
                      <div className="truncate font-semibold">
                        {summary.workout_done
                          ? `🏋️ Musculação concluída${summary.strength_workout_type ? ` · ${summary.strength_workout_type}` : ""}`
                          : summary.is_weekday ? "🏋️ Registrar Musculação (Meta Seg-Sex)" : "🏋️ Musculação Fim de Semana (Opcional)"}
                      </div>
                      <div className="text-[10px] text-purple-300/70 font-mono">
                        {summary.workout_done
                          ? `${summary.strength_workout_exercise_count || 0} exercícios • Ver cargas e RPE`
                          : "Preencher cargas, reps e metas"}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-500/30 text-purple-200 shrink-0">
                    {summary.workout_done ? "Ver/Editar" : "+ Preencher"}
                  </span>
                </button>
              </div>

              {isToday && (
                <div className="flex items-center gap-1.5 pt-1 border-t border-border/50">
                  <span className="text-[10px] text-muted-foreground font-mono">Esteira rápida:</span>
                  <button 
                    onClick={() => handleAddCardio(15)} 
                    className="flex-1 py-1 text-[11px] font-bold bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-md transition-colors"
                  >
                    +15m
                  </button>
                  <button 
                    onClick={() => handleAddCardio(30)} 
                    className="flex-1 py-1 text-[11px] font-bold bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-md transition-colors"
                  >
                    +30m
                  </button>
                  <button 
                    onClick={handleResetCardio} 
                    className="p-1 text-muted-foreground hover:text-rose-400 rounded-md transition-colors" 
                    title="Zerar minutos de esteira"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
            )}

          </div>
        </section>

        {/* ── Treinamento VALOX ── */}
        <section className="rounded-2xl border border-primary/30 bg-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-semibold text-foreground"><Target className="h-5 w-5 text-primary" /> Treinamento VALOX</h3>
              <p className="mt-1 text-xs text-muted-foreground">Registre as pontuações por exercício, mapa e localização. A evolução fica no módulo VALOX.</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-foreground">{Math.round(summary.valox_time)} min</div>
              <div className="text-xs text-muted-foreground">de treino hoje</div>
            </div>
          </div>
          <Link to="/valox" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            Abrir VALOX e registrar pontuações →
          </Link>
        </section>

        {false && (
          <>
        {/* ── Section: Treino de Mira (Multi-Software) ──────────────────── */}
        <section className="bg-card border border-border p-5 rounded-2xl space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-400" /> Treino de Mira Multi-Software
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium bg-blue-500/10 text-blue-400 px-2.5 py-1 rounded-full">
                Meta: {summary.target_aim_time} min/dia
              </span>
            </div>
          </div>

          {/* RAMP Warmup Grid */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-400" /> Aquecimento RAMP (KovaaK's / Aim Lab)
              </span>
              <span className="text-xs font-bold text-orange-400">
                {summary.warmup_scenarios.filter(s => s.completed).length}/{summary.warmup_scenarios.length} completados
              </span>
            </div>

            {summary.warmup_scenarios.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {summary.warmup_scenarios.map((scenario) => (
                  <div
                    key={scenario.scenario_name}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs transition-all ${
                      scenario.completed 
                        ? "bg-primary/10 border-primary/30 text-primary font-medium" 
                        : "bg-secondary/30 border-border text-muted-foreground"
                    }`}
                  >
                    {scenario.completed ? <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" /> : <Circle className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground/30" />}
                    <span className="truncate" title={scenario.scenario_name}>
                      {scenario.scenario_name.replace('VT ', '').replace(' Valorant', '')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-secondary/30 border border-border">
                <span className="text-xs text-muted-foreground">Nenhum cenário de aquecimento cadastrado.</span>
                <button 
                  onClick={handleRestoreWarmupScenarios}
                  className="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restaurar 12 Cenários RAMP Padrão
                </button>
              </div>
            )}
          </div>

          {/* Software Time Logs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border">
            
            {/* Kovaaks */}
            <div className="p-3 bg-secondary/30 border border-border rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-400">🟦 KovaaK's</span>
                <div className="text-sm font-bold text-foreground">{Math.round(summary.kovaaks_time)} min</div>
              </div>
              <span className="text-[11px] bg-secondary text-muted-foreground px-2 py-0.5 rounded">Auto-Sync</span>
            </div>

            {/* Aimlab */}
            <div className="p-3 bg-secondary/30 border border-border rounded-xl flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-emerald-400">🟩 Aimlabs</span>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-medium">Auto-Sync</span>
                </div>
                <div className="text-sm font-bold text-foreground">{Math.round(summary.aimlab_time)} min</div>
              </div>
              {isToday && (
                <div className="flex gap-1">
                  <button onClick={() => handleAddAimTime('aimlab_time_minutes', 15)} className="px-2 py-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold rounded" title="Adicionar tempo manual">
                    +15m
                  </button>
                  <button onClick={() => handleAddAimTime('aimlab_time_minutes', 30)} className="px-2 py-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold rounded" title="Adicionar tempo manual">
                    +30m
                  </button>
                </div>
              )}
            </div>

            {/* Aimbeast */}
            <div className="p-3 bg-secondary/30 border border-border rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-purple-400">🟪 Aimbeast</span>
                <div className="text-sm font-bold text-foreground">{Math.round(summary.aimbeast_time)} min</div>
              </div>
              {isToday && (
                <div className="flex gap-1">
                  <button onClick={() => handleAddAimTime('aimbeast_time_minutes', 15)} className="px-2 py-1 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs font-bold rounded">
                    +15m
                  </button>
                  <button onClick={() => handleAddAimTime('aimbeast_time_minutes', 30)} className="px-2 py-1 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs font-bold rounded">
                    +30m
                  </button>
                </div>
              )}
            </div>

          </div>
        </section>
          </>
        )}

        {/* ── Section: Prática no jogo (registro manual) ─────────── */}
        <section className="bg-card border border-border p-5 rounded-2xl space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Crosshair className="w-5 h-5 text-rose-400" /> Prática no jogo (Valorant)
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-muted-foreground">DM e ranqueada contam igual na meta</span>
              {temChaveHenrik && (
                <button
                  onClick={handleSyncPartidas}
                  disabled={sincronizandoPartidas}
                  title="Puxa seus últimos Deathmatches e Competitivos pela HenrikDev"
                  className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors disabled:opacity-50"
                >
                  {sincronizandoPartidas ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  {sincronizandoPartidas ? "Sincronizando…" : "Sincronizar partidas"}
                </button>
              )}
            </div>
          </div>
          {avisoSync && (
            <div className={`text-xs px-3 py-2 rounded-lg border ${avisoSync.tipo === "erro" ? "text-red-400 border-red-500/30 bg-red-500/10" : "text-muted-foreground border-border bg-secondary/30"}`}>
              {avisoSync.texto}
            </div>
          )}

          {/* The Range Toggle (some quando a pessoa desliga no perfil) */}
          {getDados().metas.the_range_ativo !== false && (
          <div 
            onClick={() => isToday && handleToggleHabit('the_range_done')}
            className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${summary.the_range_done ? 'bg-primary/10 border-primary/40' : 'bg-secondary/40 border-border hover:border-primary/30'}`}
          >
            <div className="flex items-center gap-3">
              <div className={summary.the_range_done ? "text-primary" : "text-muted-foreground/40"}>
                {summary.the_range_done ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">The Range / Aquecimento de Tiros</div>
                <div className="text-xs text-muted-foreground">Bot drills, strafe shooting e recoil control antes das partidas</div>
              </div>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded ${summary.the_range_done ? 'bg-primary/20 text-primary' : 'bg-secondary text-muted-foreground'}`}>
              {summary.the_range_done ? "Concluído ✅" : "Pendente ⬜"}
            </span>
          </div>
          )}

          <div className={`grid grid-cols-1 gap-6 pt-2 ${mostrarDm && mostrarComp ? "md:grid-cols-2" : ""}`}>
            {mostrarDm && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-foreground text-sm">Deathmatches (DMs)</h4>
                <span className="text-xs bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full font-bold">
                  {summary.dms_played} / {summary.target_dms}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleMatch('DM', -1)}
                  disabled={summary.dms_played === 0}
                  className="w-10 h-10 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-bold disabled:opacity-40"
                  title="Remover a última"
                >
                  −
                </button>
                <button
                  onClick={() => handleMatch('DM', 1)}
                  className="flex-1 h-10 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-sm font-bold transition-colors"
                >
                  + 1 DM
                </button>
              </div>
            </div>
            )}
            {mostrarComp && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-foreground text-sm">Competitivo / Ranqueadas</h4>
                <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                  {summary.comp_played} / {summary.target_comp_matches}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleMatch('Comp', -1)}
                  disabled={summary.comp_played === 0}
                  className="w-10 h-10 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-bold disabled:opacity-40"
                  title="Remover a última"
                >
                  −
                </button>
                <button
                  onClick={() => handleMatch('Comp', 1)}
                  className="flex-1 h-10 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-sm font-bold transition-colors"
                >
                  + 1 partida
                </button>
              </div>
            </div>
            )}
          </div>
        </section>

        {/* ── Section: Anotações Diárias & Aprendizados ─────────────── */}
        <section className="bg-card border border-border p-5 rounded-2xl space-y-4">
          <div className="flex flex-wrap justify-between items-start sm:items-center gap-2">
            <div>
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-purple-400" /> Anotações Diárias & Aprendizados
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Reflexões, lições do dia e validação de leitura diária ·{" "}
                <Link to="/history?aba=anotacoes" className="font-semibold text-purple-400 hover:underline">
                  Ver anotações anteriores →
                </Link>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-purple-400">
                {Math.round(summary.vod_review_minutes)} / {summary.target_vod_minutes} min ({vodPercent}%)
              </span>
              {isToday && (
                <div className="flex gap-1.5">
                  <button onClick={() => handleAddVodTime(15)} className="px-2.5 py-1 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs font-bold rounded-lg transition-colors">
                    +15m
                  </button>
                  <button onClick={() => handleAddVodTime(30)} className="px-2.5 py-1 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs font-bold rounded-lg transition-colors">
                    +30m
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <textarea
              disabled={!isToday}
              value={vodNotesInput}
              onChange={(e) => setVodNotesInput(e.target.value)}
              placeholder="Digite suas anotações, insights do dia ou descreva o que você leu (ex: Livro lido, artigo tático, conceitos de jogo...)"
              className="w-full bg-secondary/40 text-foreground border border-border rounded-xl p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[90px] resize-y"
            />
            {isToday && (
              <div className="flex flex-wrap justify-between items-center gap-2 text-[11px] text-muted-foreground">
                <span>Escolha como deseja registrar:</span>
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={handleRegisterReading} 
                    className="px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm active:scale-95"
                    title="Valida a leitura diária e contabiliza +30 min no Sistema RPG sem salvar o texto no banco de anotações"
                  >
                    📖 Registrar Leitura
                  </button>
                  <button 
                    type="button"
                    onClick={handleSaveVodNotes} 
                    className="px-3 py-1.5 bg-secondary hover:bg-secondary/80 border border-border text-foreground font-semibold rounded-lg transition-colors flex items-center gap-1.5 active:scale-95"
                    title="Salva o texto digitado permanentemente no banco de dados"
                  >
                    💾 Salvar Anotações
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Section: Diário de Mentalidade (3 colunas) ─────────────── */}
        <ThoughtRecordCard defaultDate={selectedDate} />


      </div>
      </div>

      {/* ── Modal de Registro de Treino de Musculação & Cargas ── */}
      <WorkoutLogModal
        isOpen={isWorkoutModalOpen}
        onClose={() => setIsWorkoutModalOpen(false)}
        selectedDate={selectedDate}
        onSaved={async () => {
          await fetchSummary();
          await fetchRpgStatus();
        }}
      />
    </div>
  );
}
