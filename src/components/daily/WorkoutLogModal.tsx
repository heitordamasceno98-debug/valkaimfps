import { useState, useEffect } from "react";
import {
  X,
  Dumbbell,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  TrendingUp,
  History,
  RotateCcw,
  Sparkles
} from "lucide-react";
import {
  getStrengthWorkoutByDate,
  saveStrengthWorkout,
  deleteStrengthWorkout,
  getLastStrengthWorkoutForDay,
  getLatestExerciseStats,
  getExerciseHistory,
  diaDaSemana,
  diaDoTreino,
  DIAS_TREINO,
  type StrengthWorkout,
  type StrengthWorkoutExercise,
  type ExerciseHistoryItem
} from "@/api/client";
import { playTactilePop, playGoalAchievedSound } from "@/lib/soundEffects";

interface WorkoutLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onSaved: () => void;
}

// Segunda a domingo; sábado e domingo são opcionais.
const DIAS_ORDEM = [1, 2, 3, 4, 5, 6, 0];
const ehFimDeSemana = (dia: number) => dia === 0 || dia === 6;

const novoExercicioVazio = (ordem: number): StrengthWorkoutExercise => ({
  exercise_name: "",
  order_index: ordem,
  set1_weight_kg: null,
  set1_reps: null,
  set1_rpe: 8,
  set2_weight_kg: null,
  set2_reps: null,
  set2_rpe: 8.5,
  target_next_session: "Manter carga e subir reps",
  notes: ""
});

// Copia os exercícios de uma sessão anterior (nome, cargas e metas) para editar.
const copiarExercicios = (t: StrengthWorkout): StrengthWorkoutExercise[] =>
  t.exercises.map((e, idx) => ({
    exercise_name: e.exercise_name,
    order_index: idx + 1,
    set1_weight_kg: e.set1_weight_kg ?? null,
    set1_reps: e.set1_reps ?? null,
    set1_rpe: e.set1_rpe ?? 8,
    set2_weight_kg: e.set2_weight_kg ?? null,
    set2_reps: e.set2_reps ?? null,
    set2_rpe: e.set2_rpe ?? 8.5,
    target_next_session: e.target_next_session || "Manter carga e subir reps",
    notes: ""
  }));

export default function WorkoutLogModal({
  isOpen,
  onClose,
  selectedDate,
  onSaved
}: WorkoutLogModalProps) {
  const [activeTab, setActiveTab] = useState<"form" | "history">("form");
  const [workoutDay, setWorkoutDay] = useState<number>(() => diaDaSemana(selectedDate));
  const [notes, setNotes] = useState<string>("");
  const [exercises, setExercises] = useState<StrengthWorkoutExercise[]>([novoExercicioVazio(1)]);
  // De qual sessão anterior os exercícios vieram (null = dia sem registro, começa do zero).
  const [carregadoDe, setCarregadoDe] = useState<string | null>(null);
  const [editado, setEditado] = useState<boolean>(false);

  const [existingWorkoutId, setExistingWorkoutId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [latestStats, setLatestStats] = useState<Record<string, ExerciseHistoryItem>>({});

  // History tab state
  const [historyExerciseSearch, setHistoryExerciseSearch] = useState<string>("");
  const [selectedExerciseHistory, setSelectedExerciseHistory] = useState<ExerciseHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      loadInitialData();
    }
  }, [isOpen, selectedDate]);

  const carregarUltimaSessaoDoDia = async (dia: number) => {
    const ultima = await getLastStrengthWorkoutForDay(dia, selectedDate);
    setEditado(false);
    if (ultima && ultima.exercises.length > 0) {
      setExercises(copiarExercicios(ultima));
      setCarregadoDe(ultima.date);
    } else {
      setExercises([novoExercicioVazio(1)]);
      setCarregadoDe(null);
    }
  };

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [workoutData, statsData] = await Promise.all([
        getStrengthWorkoutByDate(selectedDate),
        getLatestExerciseStats()
      ]);

      setLatestStats(statsData || {});

      if (workoutData) {
        // Já existe registro nesta data: abre ele para editar.
        setExistingWorkoutId(workoutData.id);
        setWorkoutDay(diaDoTreino(workoutData));
        setNotes(workoutData.notes || "");
        setCarregadoDe(null);
        setEditado(false);
        setExercises(
          workoutData.exercises && workoutData.exercises.length > 0
            ? workoutData.exercises
            : [novoExercicioVazio(1)]
        );
      } else {
        // Sem registro: traz a última sessão do mesmo dia da semana (ou vazio).
        const dia = diaDaSemana(selectedDate);
        setExistingWorkoutId(null);
        setNotes("");
        setWorkoutDay(dia);
        await carregarUltimaSessaoDoDia(dia);
      }
    } catch (err) {
      console.error("Erro ao carregar dados do treino:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectWorkoutDay = (dia: number) => {
    setWorkoutDay(dia);
    playTactilePop();
    // Se ainda não começou a preencher esta ficha, troca para a última sessão do dia escolhido.
    if (existingWorkoutId === null && !editado) {
      void carregarUltimaSessaoDoDia(dia);
    }
  };

  const handleAddExercise = () => {
    playTactilePop();
    setEditado(true);
    setExercises((prev) => [
      ...prev,
      {
        exercise_name: "",
        order_index: prev.length + 1,
        set1_weight_kg: null,
        set1_reps: null,
        set1_rpe: 8,
        set2_weight_kg: null,
        set2_reps: null,
        set2_rpe: 8.5,
        target_next_session: "Manter carga e subir reps",
        notes: ""
      }
    ]);
  };

  const handleRemoveExercise = (index: number) => {
    playTactilePop();
    setEditado(true);
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateExercise = (
    index: number,
    field: keyof StrengthWorkoutExercise,
    value: any
  ) => {
    setEditado(true);
    setExercises((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const copyPreviousStatsToExercise = (index: number, exerciseName: string) => {
    const prev = latestStats[exerciseName.toLowerCase().trim()];
    if (prev) {
      playTactilePop();
      setEditado(true);
      setExercises((prevEx) => {
        const copy = [...prevEx];
        copy[index] = {
          ...copy[index],
          set1_weight_kg: prev.set1_weight_kg,
          set1_reps: prev.set1_reps,
          set1_rpe: prev.set1_rpe,
          set2_weight_kg: prev.set2_weight_kg,
          set2_reps: prev.set2_reps,
          set2_rpe: prev.set2_rpe,
          target_next_session: prev.target_next_session || copy[index].target_next_session
        };
        return copy;
      });
    }
  };

  const handleSave = async () => {
    const validExercises = exercises.filter((e) => e.exercise_name.trim().length > 0);
    if (validExercises.length === 0) {
      alert("Por favor, adicione pelo menos um exercício ao treino.");
      return;
    }

    try {
      setIsSaving(true);
      await saveStrengthWorkout({
        date: selectedDate,
        workout_type: DIAS_TREINO[workoutDay],
        notes: notes.trim() || undefined,
        exercises: validExercises.map((e, idx) => ({
          ...e,
          order_index: idx + 1
        }))
      });
      playGoalAchievedSound();
      onSaved();
      onClose();
    } catch (err) {
      console.error("Erro ao salvar treino de musculação:", err);
      alert("Houve um erro ao salvar o treino de musculação.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingWorkoutId) return;
    if (!confirm("Deseja realmente excluir este registro de treino?")) return;

    try {
      setIsSaving(true);
      await deleteStrengthWorkout(existingWorkoutId);
      playTactilePop();
      onSaved();
      onClose();
    } catch (err) {
      console.error("Erro ao excluir treino:", err);
      alert("Erro ao excluir o treino.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSearchExerciseHistory = async (name: string) => {
    if (!name.trim()) return;
    setIsLoadingHistory(true);
    setHistoryExerciseSearch(name);
    try {
      const data = await getExerciseHistory(name);
      setSelectedExerciseHistory(data || []);
    } catch (err) {
      console.error("Erro ao buscar histórico:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-rose-500/30 bg-card shadow-[0_0_50px_rgba(225,29,72,0.15)] overflow-hidden">
        
        {/* ── Header ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-500/20 px-5 py-4 bg-gradient-to-r from-rose-950/40 via-red-950/20 to-black/60">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 shadow-sm">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground flex items-center gap-2">
                  [REGISTRO DE TREINO DE MUSCULAÇÃO]
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold">
                  {selectedDate}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Acompanhamento de carga, repetições, RPE e metas de progressão (Segunda a Sexta, Sábado e Domingo opcionais).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tabs */}
            <div className="flex rounded-lg bg-black/60 p-1 border border-white/10 text-xs font-mono">
              <button
                type="button"
                onClick={() => setActiveTab("form")}
                className={`px-3 py-1 rounded-md transition-all ${
                  activeTab === "form"
                    ? "bg-rose-500 text-white font-bold shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Ficha do Dia
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className={`flex items-center gap-1 px-3 py-1 rounded-md transition-all ${
                  activeTab === "history"
                    ? "bg-rose-500 text-white font-bold shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Progressão de Cargas
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {isLoading ? (
            <div className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3 font-mono text-sm">
              <div className="w-8 h-8 rounded-full border-2 border-rose-500 border-t-transparent animate-spin" />
              <span>Carregando registro de musculação...</span>
            </div>
          ) : activeTab === "form" ? (
            <>
              {/* ── Dia da semana ── */}
              <div>
                <label className="block text-xs font-mono font-bold text-rose-400 uppercase tracking-wider mb-2">
                  Dia do Treino
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {DIAS_ORDEM.map((dia) => {
                    const isSelected = workoutDay === dia;
                    const opcional = ehFimDeSemana(dia);
                    return (
                      <button
                        key={dia}
                        type="button"
                        onClick={() => handleSelectWorkoutDay(dia)}
                        className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "border-rose-500 bg-rose-500/20 text-foreground shadow-[0_0_15px_rgba(225,29,72,0.25)] ring-1 ring-rose-500"
                            : opcional
                              ? "border-dashed border-white/15 bg-black/30 text-muted-foreground hover:border-white/25 hover:bg-white/5"
                              : "border-white/10 bg-black/40 text-muted-foreground hover:border-white/20 hover:bg-white/5"
                        }`}
                      >
                        <span className="text-xs font-bold text-foreground font-mono flex items-center justify-between w-full">
                          {DIAS_TREINO[dia]}
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />}
                        </span>
                        <span className="text-[10px] text-muted-foreground truncate w-full mt-0.5">
                          {opcional ? "Opcional" : "Seg a Sex"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── Origem dos exercícios ── */}
              {existingWorkoutId === null && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                    {carregadoDe ? (
                      <>
                        Exercícios da última <strong className="text-rose-300">{DIAS_TREINO[workoutDay]}</strong> ({carregadoDe}). Ajuste e salve.
                      </>
                    ) : (
                      <>
                        Nenhum treino de <strong className="text-rose-300">{DIAS_TREINO[workoutDay]}</strong> ainda. Cadastre do zero.
                      </>
                    )}
                  </span>
                  {editado && (
                    <button
                      type="button"
                      onClick={() => { playTactilePop(); void carregarUltimaSessaoDoDia(workoutDay); }}
                      className="text-xs font-mono font-semibold text-rose-400 hover:text-rose-300 underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Desfazer alterações
                    </button>
                  )}
                </div>
              )}
              {/* ── Exercises Section ── */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider">
                    Exercícios da Sessão ({exercises.length})
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    2 séries por exercício • Carga por halter ou barra
                  </span>
                </div>

                <div className="space-y-4">
                  {exercises.map((ex, idx) => {
                    const prevStat = latestStats[ex.exercise_name.toLowerCase().trim()];

                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-white/10 bg-black/50 space-y-3 hover:border-rose-500/30 transition-all group"
                      >
                        {/* Exercise Top Row */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-rose-500/20 text-rose-400 text-xs font-mono font-black">
                              {idx + 1}
                            </span>
                            <input
                              type="text"
                              value={ex.exercise_name}
                              placeholder="Nome do Exercício (ex.: Supino Reto com Halteres)"
                              onChange={(e) =>
                                handleUpdateExercise(idx, "exercise_name", e.target.value)
                              }
                              className="w-full bg-secondary/60 text-foreground border border-border rounded-lg px-3 py-1.5 text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-rose-500"
                            />
                          </div>

                          <div className="flex items-center gap-2 justify-end">
                            {/* Previous Session Badge */}
                            {prevStat && (
                              <button
                                type="button"
                                onClick={() => copyPreviousStatsToExercise(idx, ex.exercise_name)}
                                className="flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 hover:bg-rose-500/20 transition-all"
                                title={`Última sessão (${prevStat.date}): S1: ${prevStat.set1_weight_kg || 0}kg x ${prevStat.set1_reps || 0}r | S2: ${prevStat.set2_weight_kg || 0}kg x ${prevStat.set2_reps || 0}r. Clique para copiar.`}
                              >
                                <History className="w-3 h-3 text-rose-400" />
                                <span>
                                  Última: {prevStat.set1_weight_kg ?? "-"}kg x {prevStat.set1_reps ?? "-"}r
                                </span>
                              </button>
                            )}

                            {exercises.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveExercise(idx)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                title="Remover exercício"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Sets Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          
                          {/* Série 1 */}
                          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-2">
                            <div className="flex items-center justify-between text-xs font-mono font-bold text-foreground">
                              <span className="text-rose-400">SÉRIE 1</span>
                              <span className="text-[10px] text-muted-foreground">Principal / Aquecida</span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[10px] text-muted-foreground block font-mono">
                                  Carga (kg)
                                </label>
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  value={ex.set1_weight_kg ?? ""}
                                  placeholder="kg halter"
                                  onChange={(e) =>
                                    handleUpdateExercise(
                                      idx,
                                      "set1_weight_kg",
                                      e.target.value ? parseFloat(e.target.value) : null
                                    )
                                  }
                                  className="w-full bg-card border border-border rounded-md px-2 py-1 text-xs font-bold text-foreground text-center focus:outline-none focus:ring-1 focus:ring-rose-500"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] text-muted-foreground block font-mono">
                                  Repetições
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max="100"
                                  value={ex.set1_reps ?? ""}
                                  placeholder="reps"
                                  onChange={(e) =>
                                    handleUpdateExercise(
                                      idx,
                                      "set1_reps",
                                      e.target.value ? parseInt(e.target.value) : null
                                    )
                                  }
                                  className="w-full bg-card border border-border rounded-md px-2 py-1 text-xs font-bold text-foreground text-center focus:outline-none focus:ring-1 focus:ring-rose-500"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] text-muted-foreground block font-mono">
                                  RPE (1-10)
                                </label>
                                <input
                                  type="number"
                                  step="0.5"
                                  min="1"
                                  max="10"
                                  value={ex.set1_rpe ?? ""}
                                  placeholder="8.5"
                                  onChange={(e) =>
                                    handleUpdateExercise(
                                      idx,
                                      "set1_rpe",
                                      e.target.value ? parseFloat(e.target.value) : null
                                    )
                                  }
                                  className="w-full bg-card border border-border rounded-md px-2 py-1 text-xs font-bold text-amber-400 text-center focus:outline-none focus:ring-1 focus:ring-rose-500"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Série 2 */}
                          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-2">
                            <div className="flex items-center justify-between text-xs font-mono font-bold text-foreground">
                              <span className="text-rose-400">SÉRIE 2</span>
                              <span className="text-[10px] text-muted-foreground">Intensidade Máxima</span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[10px] text-muted-foreground block font-mono">
                                  Carga (kg)
                                </label>
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  value={ex.set2_weight_kg ?? ""}
                                  placeholder="kg halter"
                                  onChange={(e) =>
                                    handleUpdateExercise(
                                      idx,
                                      "set2_weight_kg",
                                      e.target.value ? parseFloat(e.target.value) : null
                                    )
                                  }
                                  className="w-full bg-card border border-border rounded-md px-2 py-1 text-xs font-bold text-foreground text-center focus:outline-none focus:ring-1 focus:ring-rose-500"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] text-muted-foreground block font-mono">
                                  Repetições
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max="100"
                                  value={ex.set2_reps ?? ""}
                                  placeholder="reps"
                                  onChange={(e) =>
                                    handleUpdateExercise(
                                      idx,
                                      "set2_reps",
                                      e.target.value ? parseInt(e.target.value) : null
                                    )
                                  }
                                  className="w-full bg-card border border-border rounded-md px-2 py-1 text-xs font-bold text-foreground text-center focus:outline-none focus:ring-1 focus:ring-rose-500"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] text-muted-foreground block font-mono">
                                  RPE (1-10)
                                </label>
                                <input
                                  type="number"
                                  step="0.5"
                                  min="1"
                                  max="10"
                                  value={ex.set2_rpe ?? ""}
                                  placeholder="9.0"
                                  onChange={(e) =>
                                    handleUpdateExercise(
                                      idx,
                                      "set2_rpe",
                                      e.target.value ? parseFloat(e.target.value) : null
                                    )
                                  }
                                  className="w-full bg-card border border-border rounded-md px-2 py-1 text-xs font-bold text-amber-400 text-center focus:outline-none focus:ring-1 focus:ring-rose-500"
                                />
                              </div>
                            </div>
                          </div>

                        </div>

                        {/* Meta para Próxima Sessão */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-border/40 text-xs">
                          <span className="text-[11px] font-mono text-muted-foreground">
                            Meta p/ próxima sessão:
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateExercise(
                                  idx,
                                  "target_next_session",
                                  "Manter carga e subir reps"
                                )
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-all ${
                                ex.target_next_session === "Manter carga e subir reps"
                                  ? "bg-blue-500/20 border border-blue-500/50 text-blue-300"
                                  : "bg-secondary/40 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              Manter carga e subir reps
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateExercise(
                                  idx,
                                  "target_next_session",
                                  "Subir carga"
                                )
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-all ${
                                ex.target_next_session === "Subir carga"
                                  ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-300"
                                  : "bg-secondary/40 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              Subir carga 🔥
                            </button>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>

                {/* Add Exercise Button */}
                <button
                  type="button"
                  onClick={handleAddExercise}
                  className="w-full py-2.5 rounded-xl border border-dashed border-rose-500/40 bg-rose-500/5 hover:bg-rose-500/10 text-rose-300 font-mono text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Adicionar Exercício
                </button>
              </div>

              {/* ── Observações / Sensações ── */}
              <div>
                <label className="block text-xs font-mono font-bold text-rose-400 uppercase tracking-wider mb-1.5">
                  Observações / Sensações da Sessão
                </label>
                <textarea
                  value={notes}
                  rows={2}
                  placeholder="Ex.: ajuste no banco, desconforto articular, fácil/difícil, pegada neutra..."
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-secondary/40 border border-border rounded-xl px-3.5 py-2.5 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </>
          ) : (
            /* ── Progressão de Cargas (History Tab) ── */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-white/10 bg-black/40">
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-mono">
                    <TrendingUp className="w-4 h-4 text-rose-400" />
                    Histórico & Progressão de Cargas por Exercício
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Selecione um exercício para acompanhar a evolução das cargas e repetições sessão a sessão.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={historyExerciseSearch}
                    placeholder="Nome do exercício..."
                    onChange={(e) => setHistoryExerciseSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSearchExerciseHistory(historyExerciseSearch);
                    }}
                    className="bg-secondary/60 text-foreground border border-border rounded-lg px-3 py-1.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleSearchExerciseHistory(historyExerciseSearch)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-mono font-bold hover:bg-rose-600 transition-colors"
                  >
                    Buscar
                  </button>
                </div>
              </div>

              {/* Quick Exercise Pills from Active Workout */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono text-muted-foreground">Consultar rápido:</span>
                {exercises
                  .filter((e) => e.exercise_name.trim().length > 0)
                  .map((e, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSearchExerciseHistory(e.exercise_name)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                        historyExerciseSearch.toLowerCase() === e.exercise_name.toLowerCase()
                          ? "bg-rose-500/20 border-rose-500 text-rose-300 font-bold"
                          : "bg-secondary/40 border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {e.exercise_name}
                    </button>
                  ))}
              </div>

              {/* History Table */}
              {isLoadingHistory ? (
                <div className="py-12 text-center text-muted-foreground font-mono text-xs">
                  Buscando histórico de evolução...
                </div>
              ) : selectedExerciseHistory.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-secondary/60 border-b border-border text-muted-foreground">
                      <tr>
                        <th className="p-3">Data</th>
                        <th className="p-3">Treino</th>
                        <th className="p-3">Série 1</th>
                        <th className="p-3">Série 2</th>
                        <th className="p-3">Meta Próxima Sessão</th>
                        <th className="p-3">Observações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 bg-black/40">
                      {selectedExerciseHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-white/5 transition-colors">
                          <td className="p-3 font-bold text-foreground whitespace-nowrap">{item.date}</td>
                          <td className="p-3 text-rose-300 whitespace-nowrap">{item.workout_type}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="text-foreground font-bold">{item.set1_weight_kg ?? "-"} kg</span>{" "}
                            x {item.set1_reps ?? "-"} reps{" "}
                            <span className="text-amber-400 font-bold">| RPE {item.set1_rpe ?? "-"}</span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="text-foreground font-bold">{item.set2_weight_kg ?? "-"} kg</span>{" "}
                            x {item.set2_reps ?? "-"} reps{" "}
                            <span className="text-amber-400 font-bold">| RPE {item.set2_rpe ?? "-"}</span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.target_next_session === "Subir carga"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                            }`}>
                              {item.target_next_session || "-"}
                            </span>
                          </td>
                          <td className="p-3 text-muted-foreground truncate max-w-xs">{item.notes || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center rounded-xl border border-dashed border-white/10 text-muted-foreground font-mono text-xs">
                  Nenhum registro histórico encontrado para este exercício. Faça o primeiro registro hoje!
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer Actions ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-500/20 px-5 py-3.5 bg-black/70">
          <div>
            {existingWorkoutId && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving}
                className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-mono font-bold transition-colors disabled:opacity-50"
              >
                Excluir Treino
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 text-xs font-mono font-bold transition-colors"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-mono font-bold shadow-[0_0_20px_rgba(225,29,72,0.4)] transition-all active:scale-95 disabled:opacity-50"
            >
              {isSaving ? (
                <span>Salvando...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Salvar Treino</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
