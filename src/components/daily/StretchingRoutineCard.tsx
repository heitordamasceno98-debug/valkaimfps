import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Dumbbell,
  HeartPulse,
  Info,
  Sparkles,
  X,
  Clock,
} from "lucide-react";

interface StretchingRoutineCardProps {
  isDone: boolean;
  isToday: boolean;
  selectedDate: string; // "YYYY-MM-DD"
  onToggle: () => void;
}

const PRE_GAME_ITEMS = [
  { name: "Tendon Glides", detail: "5 repetições cada mão" },
  { name: "Rotações de Punho", detail: "15s cada sentido" },
  { name: "Gyroball (Leve)", detail: "40s mão direita / 30s mão esquerda" },
  { name: "Abertura de dedos ativa", detail: "12 reps suaves" },
];

const STRENGTH_ITEMS = [
  { name: "Haltere 1kg - Extensão de Punho", detail: "3x15" },
  { name: "Haltere 1kg - Flexão de Punho", detail: "2x15" },
  { name: "Haltere 1kg - Pronação/Supinação", detail: "2x10" },
  { name: "Extensor de Dedos (Elásticos / Fita)", detail: "3x12-15" },
  { name: "Alongamento Flexores + Extensores", detail: "30s cada" },
];

const RECOVERY_ITEMS = [
  { name: "Alongamento Prayer / Reverse Prayer", detail: "30s" },
  { name: "Deslizamento do Nervo Mediano", detail: "5 repetições suaves" },
  { name: "Sacudir as mãos e descompressão", detail: "Soltura total" },
];

const DAY_NAMES = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

export default function StretchingRoutineCard({
  isDone,
  isToday,
  selectedDate,
  onToggle,
}: StretchingRoutineCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Compute day of week from selectedDate (avoid timezone shifts)
  const [year, month, day] = selectedDate.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);
  const dayOfWeek = dateObj.getDay(); // 0 = Domingo, 1 = Segunda ... 6 = Sábado
  const dayName = DAY_NAMES[dayOfWeek];

  const isStrengthDay = dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5; // Seg, Qua, Sex
  const isRecoveryDay = dayOfWeek === 2 || dayOfWeek === 4 || dayOfWeek === 6; // Ter, Qui, Sáb
  const isSunday = dayOfWeek === 0;

  const currentRoutineType = isStrengthDay
    ? "Força"
    : isRecoveryDay
    ? "Recuperação"
    : "Descanso Ativo";

  const totalTimeEstimate = isStrengthDay ? "17 min" : isRecoveryDay ? "8 min" : "5 min";

  return (
    <>
      <div
        className={`p-4 rounded-xl border flex flex-col justify-between transition-all duration-200 ${
          isDone
            ? "bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.06)]"
            : "bg-secondary/40 border-border hover:border-primary/30"
        }`}
      >
        {/* ── Top Header: Click to Toggle ── */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/40">
            <div
              onClick={() => isToday && onToggle()}
              className="flex items-center gap-3 cursor-pointer select-none group"
              title={isToday ? "Clique para marcar como feito/pendente" : "Modo histórico (somente leitura)"}
            >
              <div
                className={`transition-colors ${
                  isDone
                    ? "text-emerald-400"
                    : "text-muted-foreground/40 group-hover:text-primary transition-colors"
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Circle className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <span>Alongamento & Fisioterapia</span>
                  <span className="text-xs font-mono text-muted-foreground font-normal">
                    ({totalTimeEstimate})
                  </span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="font-medium text-foreground/80">{dayName}</span>
                  <span>•</span>
                  <span
                    className={`font-semibold ${
                      isStrengthDay
                        ? "text-amber-400"
                        : isRecoveryDay
                        ? "text-cyan-400"
                        : "text-emerald-400"
                    }`}
                  >
                    Rotina de {currentRoutineType}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border border-border bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                title="Ver guia completo da semana"
              >
                <Info className="w-3.5 h-3.5 text-primary" />
                <span>Guia Completo</span>
              </button>

              <button
                type="button"
                onClick={() => isToday && onToggle()}
                className={`text-xs font-bold px-3 py-1 rounded-lg border cursor-pointer transition-all flex items-center gap-1.5 ${
                  isDone
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-sm"
                    : "bg-secondary text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                {isDone ? "Concluído ✅" : "Marcar Feito"}
              </button>
            </div>
          </div>

          {/* ── Routine Exercises for Today: 2 Columns ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
            {/* Bloco 1: Pré-Jogo (Diário - 5 min) */}
            <div className="p-3 rounded-lg bg-card/60 border border-border/60 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-foreground pb-1 border-b border-border/30">
                <span className="flex items-center gap-1.5 text-primary">
                  <HeartPulse className="w-4 h-4 text-rose-400" />
                  PRÉ-JOGO (Diário — 5 min)
                </span>
                <span className="text-[10px] text-muted-foreground font-mono bg-secondary/60 px-1.5 py-0.5 rounded">
                  4 passos
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {PRE_GAME_ITEMS.map((item, idx) => (
                  <li key={idx} className="flex items-baseline justify-between gap-2">
                    <span className={`${isDone ? "line-through opacity-75" : "text-foreground/90 font-medium"}`}>
                      • {item.name}:
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground shrink-0 font-medium">
                      {item.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bloco 2: Pós-Jogo (Depende do dia da semana) */}
            <div
              className={`p-3 rounded-lg border space-y-2 ${
                isStrengthDay
                  ? "bg-amber-500/5 border-amber-500/20"
                  : isRecoveryDay
                  ? "bg-cyan-500/5 border-cyan-500/20"
                  : "bg-secondary/40 border-border/60"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold pb-1 border-b border-border/30">
                <span
                  className={`flex items-center gap-1.5 ${
                    isStrengthDay
                      ? "text-amber-400"
                      : isRecoveryDay
                      ? "text-cyan-400"
                      : "text-emerald-400"
                  }`}
                >
                  <Dumbbell className="w-4 h-4" />
                  PÓS-JOGO — {isStrengthDay ? "FORÇA (12 min)" : isRecoveryDay ? "RECUPERAÇÃO (3 min)" : "DESCANSO ATIVO"}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono bg-secondary/60 px-1.5 py-0.5 rounded">
                  {isStrengthDay ? "Seg / Qua / Sex" : isRecoveryDay ? "Ter / Qui / Sáb" : "Domingo"}
                </span>
              </div>

              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {isStrengthDay &&
                  STRENGTH_ITEMS.map((item, idx) => (
                    <li key={idx} className="flex items-baseline justify-between gap-2">
                      <span className={`${isDone ? "line-through opacity-75" : "text-foreground/90 font-medium"}`}>
                        • {item.name}:
                      </span>
                      <span className="font-mono text-[11px] text-amber-300/90 shrink-0 font-bold">
                        {item.detail}
                      </span>
                    </li>
                  ))}

                {isRecoveryDay &&
                  RECOVERY_ITEMS.map((item, idx) => (
                    <li key={idx} className="flex items-baseline justify-between gap-2">
                      <span className={`${isDone ? "line-through opacity-75" : "text-foreground/90 font-medium"}`}>
                        • {item.name}:
                      </span>
                      <span className="font-mono text-[11px] text-cyan-300/90 shrink-0 font-bold">
                        {item.detail}
                      </span>
                    </li>
                  ))}

                {isSunday && (
                  <li className="text-xs text-muted-foreground italic py-1">
                    • Descompressão articular suave, hidratação e descanso completo da musculatura.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* ── Bottom Click Prompt ── */}
        {isToday && (
          <div className="pt-2.5 mt-2.5 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
            <span className="text-[11px]">
              {isDone 
                ? "✓ Rotina de alongamento e fisioterapia concluída hoje. Lembre-se de fazer pausas ergonômicas." 
                : "Execute o pré-jogo antes da sessão e o pós-jogo após encerrar as partidas. Clique para marcar."}
            </span>
            <button
              type="button"
              onClick={onToggle}
              className="font-bold text-xs text-primary hover:underline shrink-0 ml-3"
            >
              {isDone ? "Desmarcar" : "Marcar Feito"}
            </button>
          </div>
        )}
      </div>

      {/* ── Modal Guia Completo da Semana ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-black text-foreground">
                    Guia de Fisioterapia & Alongamento
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    Protocolo diário para prevenção de lesões e consistência mecânica
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Seção 1: Pré-jogo */}
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between font-bold text-rose-400">
                  <span className="flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4" /> [ ] PRÉ-JOGO (Diário - 5 min)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20">
                    Todos os dias
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Aquecimento dinâmico e deslizamento neural antes de encostar na mira:
                </p>
                <ul className="space-y-1.5 text-[11px] text-foreground font-medium pl-1">
                  {PRE_GAME_ITEMS.map((item, i) => (
                    <li key={i} className="flex justify-between border-b border-border/30 pb-1">
                      <span>• {item.name}</span>
                      <span className="font-mono text-muted-foreground">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Seção 2: Dias de Força */}
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between font-bold text-amber-400">
                  <span className="flex items-center gap-1.5">
                    <Dumbbell className="w-4 h-4" /> [ ] PÓS-JOGO - DIAS DE FORÇA (12 min)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20">
                    Seg / Qua / Sex
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Fortalecimento de antebraço, extensores e estabilização de punho:
                </p>
                <ul className="space-y-1.5 text-[11px] text-foreground font-medium pl-1">
                  {STRENGTH_ITEMS.map((item, i) => (
                    <li key={i} className="flex justify-between border-b border-border/30 pb-1">
                      <span>• {item.name}</span>
                      <span className="font-mono text-muted-foreground">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Seção 3: Dias de Recuperação */}
              <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between font-bold text-cyan-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" /> [ ] PÓS-JOGO - DIAS DE RECUPERAÇÃO (3 min)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20">
                    Ter / Qui / Sáb
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Descompressão leve, liberação de tensão e deslizamento do nervo mediano:
                </p>
                <ul className="space-y-1.5 text-[11px] text-foreground font-medium pl-1">
                  {RECOVERY_ITEMS.map((item, i) => (
                    <li key={i} className="flex justify-between border-b border-border/30 pb-1">
                      <span>• {item.name}</span>
                      <span className="font-mono text-muted-foreground">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-primary text-primary-foreground font-bold text-xs rounded-xl hover:bg-primary/90 transition-all"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
