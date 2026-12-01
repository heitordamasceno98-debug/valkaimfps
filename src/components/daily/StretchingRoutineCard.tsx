import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Dumbbell, HeartPulse, Info, Pencil, Plus, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { aoMudar, getDados } from "@/data/store";
import {
  rotinaAtual,
  rotinaSugerida,
  salvarRotina,
  type BlocoPosJogo,
  type ItemAlongamento,
  type RotinaAlongamento,
} from "@/data/alongamento";

interface StretchingRoutineCardProps {
  isDone: boolean;
  isToday: boolean;
  selectedDate: string; // "YYYY-MM-DD"
  onToggle: () => void;
}

const DAY_NAMES = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Cor de cada bloco pós-jogo (o primeiro em âmbar, o segundo em ciano), como na rotina original
const CORES_POS = [
  { texto: "text-amber-400", detalhe: "text-amber-300/90", fundo: "bg-amber-500/5 border-amber-500/20", guia: "bg-amber-500/10 border-amber-500/20", etiqueta: "bg-amber-500/20" },
  { texto: "text-cyan-400", detalhe: "text-cyan-300/90", fundo: "bg-cyan-500/5 border-cyan-500/20", guia: "bg-cyan-500/10 border-cyan-500/20", etiqueta: "bg-cyan-500/20" },
];

function diasTexto(dias: number[]) {
  return dias.length ? [...dias].sort().map((d) => DIAS_CURTOS[d]).join(" / ") : "nenhum dia";
}

const campo = "w-full min-w-0 bg-background/60 border border-border rounded-md px-2 py-1 text-[11px] text-foreground";

function EditorItens({ itens, mudar }: { itens: ItemAlongamento[]; mudar: (l: ItemAlongamento[]) => void }) {
  return (
    <div className="space-y-1.5">
      {itens.map((item, i) => (
        <div key={i} className="flex gap-1.5 items-center">
          <input
            className={campo}
            value={item.name}
            placeholder="Exercício"
            aria-label="Exercício"
            onChange={(e) => mudar(itens.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
          />
          <input
            className={`${campo} sm:max-w-[40%]`}
            value={item.detail}
            placeholder="Séries / tempo"
            aria-label="Séries ou tempo"
            onChange={(e) => mudar(itens.map((x, j) => (j === i ? { ...x, detail: e.target.value } : x)))}
          />
          <button
            type="button"
            onClick={() => mudar(itens.filter((_, j) => j !== i))}
            className="p-1 rounded-md text-muted-foreground hover:text-red-400 hover:bg-red-500/10 shrink-0"
            aria-label="Tirar exercício"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => mudar([...itens, { name: "", detail: "" }])}
        className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
      >
        <Plus className="w-3.5 h-3.5" /> Adicionar exercício
      </button>
    </div>
  );
}

function ListaItens({ itens, riscado, corDetalhe }: { itens: ItemAlongamento[]; riscado: boolean; corDetalhe: string }) {
  if (!itens.length) return <li className="italic">Nenhum exercício. Edite no guia.</li>;
  return (
    <>
      {itens.map((item, idx) => (
        <li key={idx} className="flex items-baseline justify-between gap-2">
          <span className={riscado ? "line-through opacity-75" : "text-foreground/90 font-medium"}>• {item.name}{item.detail ? ":" : ""}</span>
          <span className={`font-mono text-[11px] shrink-0 font-medium ${corDetalhe}`}>{item.detail}</span>
        </li>
      ))}
    </>
  );
}

export default function StretchingRoutineCard({ isDone, isToday, selectedDate, onToggle }: StretchingRoutineCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rotina, setRotina] = useState<RotinaAlongamento>(rotinaAtual);
  const [rascunho, setRascunho] = useState<RotinaAlongamento | null>(null);
  useEffect(() => aoMudar(() => setRotina(rotinaAtual())), []);

  const [year, month, day] = selectedDate.split("-").map(Number);
  const dayOfWeek = new Date(year, month - 1, day).getDay();
  const dayName = DAY_NAMES[dayOfWeek];

  const indicePos = rotina.pos.findIndex((b) => b.dias.includes(dayOfWeek));
  const blocoHoje: BlocoPosJogo | null = indicePos >= 0 ? rotina.pos[indicePos] : null;
  const cor = CORES_POS[Math.max(0, indicePos)];
  const totalPassos = rotina.pre.length + (blocoHoje?.itens.length ?? 0);

  const fechar = () => {
    setIsModalOpen(false);
    setRascunho(null);
  };

  const salvar = () => {
    if (!rascunho) return;
    const limpar = (l: ItemAlongamento[]) => l.map((i) => ({ name: i.name.trim(), detail: i.detail.trim() })).filter((i) => i.name);
    const nova: RotinaAlongamento = {
      pre: limpar(rascunho.pre),
      pos: rascunho.pos.map((b) => ({ ...b, titulo: b.titulo.trim() || "Pós-jogo", dias: [...b.dias].sort(), itens: limpar(b.itens) })),
      descanso: rascunho.descanso.trim(),
    };
    // Igual à sugestão: volta a seguir a sugestão (e recebe melhorias futuras dela)
    salvarRotina(JSON.stringify(nova) === JSON.stringify(rotinaSugerida()) ? null : nova);
    setRascunho(null);
  };

  const mudarBloco = (i: number, b: Partial<BlocoPosJogo>) =>
    setRascunho((r) => {
      if (!r) return r;
      const pos = r.pos.map((x, j) => (j === i ? { ...x, ...b } : x));
      // Um dia só pode ter um bloco pós-jogo
      if (b.dias) {
        const outro = 1 - i;
        if (pos[outro]) pos[outro] = { ...pos[outro], dias: pos[outro].dias.filter((d) => !b.dias!.includes(d)) };
      }
      return { ...r, pos };
    });

  const exibida = rascunho ?? rotina;

  return (
    <>
      <div
        className={`p-4 rounded-xl border flex flex-col justify-between transition-all duration-200 ${
          isDone ? "bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.06)]" : "bg-secondary/40 border-border hover:border-primary/30"
        }`}
      >
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/40">
            <div
              onClick={() => isToday && onToggle()}
              className="flex items-center gap-3 cursor-pointer select-none group"
              title={isToday ? "Clique para marcar como feito/pendente" : "Modo histórico (somente leitura)"}
            >
              <div className={isDone ? "text-emerald-400" : "text-muted-foreground/40 group-hover:text-primary transition-colors"}>
                {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <span>Alongamento & Fisioterapia</span>
                  <span className="text-xs font-mono text-muted-foreground font-normal">({totalPassos} passos)</span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="font-medium text-foreground/80">{dayName}</span>
                  <span>•</span>
                  <span className={`font-semibold ${blocoHoje ? cor.texto : "text-emerald-400"}`}>
                    Rotina de {blocoHoje ? blocoHoje.titulo : "Descanso Ativo"}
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
                title="Ver e editar a rotina da semana"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
            <div className="p-3 rounded-lg bg-card/60 border border-border/60 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-foreground pb-1 border-b border-border/30">
                <span className="flex items-center gap-1.5 text-primary">
                  <HeartPulse className="w-4 h-4 text-rose-400" />
                  PRÉ-JOGO (Diário)
                </span>
                <span className="text-[10px] text-muted-foreground font-mono bg-secondary/60 px-1.5 py-0.5 rounded">
                  {rotina.pre.length} passos
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <ListaItens itens={rotina.pre} riscado={isDone} corDetalhe="text-muted-foreground" />
              </ul>
            </div>

            <div className={`p-3 rounded-lg border space-y-2 ${blocoHoje ? cor.fundo : "bg-secondary/40 border-border/60"}`}>
              <div className="flex items-center justify-between text-xs font-bold pb-1 border-b border-border/30">
                <span className={`flex items-center gap-1.5 ${blocoHoje ? cor.texto : "text-emerald-400"}`}>
                  <Dumbbell className="w-4 h-4" />
                  PÓS-JOGO — {blocoHoje ? blocoHoje.titulo.toUpperCase() : "DESCANSO ATIVO"}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono bg-secondary/60 px-1.5 py-0.5 rounded">
                  {blocoHoje ? diasTexto(blocoHoje.dias) : DIAS_CURTOS[dayOfWeek]}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {blocoHoje ? (
                  <ListaItens itens={blocoHoje.itens} riscado={isDone} corDetalhe={`${cor.detalhe} font-bold`} />
                ) : (
                  <li className="text-xs text-muted-foreground italic py-1">• {rotina.descanso || "Descanso."}</li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {isToday && (
          <div className="pt-2.5 mt-2.5 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
            <span className="text-[11px]">
              {isDone
                ? "✓ Rotina de alongamento e fisioterapia concluída hoje. Lembre-se de fazer pausas ergonômicas."
                : "Execute o pré-jogo antes da sessão e o pós-jogo após encerrar as partidas. Clique para marcar."}
            </span>
            <button type="button" onClick={onToggle} className="font-bold text-xs text-primary hover:underline shrink-0 ml-3">
              {isDone ? "Desmarcar" : "Marcar Feito"}
            </button>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-black text-foreground">Guia de Fisioterapia & Alongamento</h3>
                  <span className="text-xs text-muted-foreground">Protocolo diário para prevenção de lesões e consistência mecânica</span>
                </div>
              </div>
              <button type="button" onClick={fechar} className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary" aria-label="Fechar">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-[11px] text-muted-foreground space-y-2">
              <p>
                {getDados().alongamento === null ? (
                  <>
                    Esta rotina é uma <strong className="text-foreground">sugestão base</strong> montada pelo Valk. Ela é sua: tire,
                    coloque ou troque exercícios, ajuste séries e tempos e escolha em que dias cada bloco pós-jogo entra.
                  </>
                ) : (
                  <>Você está usando a sua rotina. Dá para editar de novo ou voltar para a sugestão base quando quiser.</>
                )}
              </p>
              {!rascunho ? (
                <button
                  type="button"
                  onClick={() => setRascunho(structuredClone(rotina))}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold text-xs"
                >
                  <Pencil className="w-3.5 h-3.5" /> Editar rotina
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRascunho(rotinaSugerida())}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary border border-border font-bold text-xs text-foreground"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Voltar para a sugestão base
                </button>
              )}
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between font-bold text-rose-400">
                  <span className="flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4" /> PRÉ-JOGO
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20">Todos os dias</span>
                </div>
                <p className="text-[11px] text-muted-foreground">Aquecimento dinâmico e deslizamento neural antes de encostar na mira:</p>
                {rascunho ? (
                  <EditorItens itens={rascunho.pre} mudar={(pre) => setRascunho({ ...rascunho, pre })} />
                ) : (
                  <ul className="space-y-1.5 text-[11px] text-foreground font-medium pl-1">
                    {exibida.pre.map((item, i) => (
                      <li key={i} className="flex justify-between gap-2 border-b border-border/30 pb-1">
                        <span>• {item.name}</span>
                        <span className="font-mono text-muted-foreground text-right">{item.detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {exibida.pos.map((b, i) => {
                const c = CORES_POS[i] ?? CORES_POS[0];
                return (
                  <div key={i} className={`p-3.5 border rounded-xl space-y-2 ${c.guia}`}>
                    <div className={`flex items-center justify-between gap-2 font-bold ${c.texto}`}>
                      {rascunho ? (
                        <input
                          className={`${campo} font-bold`}
                          value={b.titulo}
                          aria-label="Nome do bloco pós-jogo"
                          onChange={(e) => mudarBloco(i, { titulo: e.target.value })}
                        />
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <Dumbbell className="w-4 h-4" /> PÓS-JOGO — {b.titulo.toUpperCase()}
                        </span>
                      )}
                      {!rascunho && <span className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 ${c.etiqueta}`}>{diasTexto(b.dias)}</span>}
                    </div>
                    {rascunho && (
                      <div className="flex flex-wrap gap-1" role="group" aria-label={`Dias do bloco ${b.titulo}`}>
                        {DIAS_CURTOS.map((nome, d) => {
                          const ativo = b.dias.includes(d);
                          return (
                            <button
                              key={d}
                              type="button"
                              aria-pressed={ativo}
                              onClick={() => mudarBloco(i, { dias: ativo ? b.dias.filter((x) => x !== d) : [...b.dias, d] })}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                ativo ? `${c.etiqueta} ${c.texto} border-transparent` : "border-border text-muted-foreground"
                              }`}
                            >
                              {nome}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {rascunho ? (
                      <EditorItens itens={b.itens} mudar={(itens) => mudarBloco(i, { itens })} />
                    ) : (
                      <ul className="space-y-1.5 text-[11px] text-foreground font-medium pl-1">
                        {b.itens.map((item, k) => (
                          <li key={k} className="flex justify-between gap-2 border-b border-border/30 pb-1">
                            <span>• {item.name}</span>
                            <span className="font-mono text-muted-foreground text-right">{item.detail}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between font-bold text-emerald-400">
                  <span>DESCANSO ATIVO</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20">
                    {diasTexto([0, 1, 2, 3, 4, 5, 6].filter((d) => !exibida.pos.some((b) => b.dias.includes(d))))}
                  </span>
                </div>
                {rascunho ? (
                  <input
                    className={campo}
                    value={rascunho.descanso}
                    aria-label="Orientação dos dias de descanso"
                    onChange={(e) => setRascunho({ ...rascunho, descanso: e.target.value })}
                  />
                ) : (
                  <p className="text-[11px] text-muted-foreground">{exibida.descanso}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              {rascunho ? (
                <>
                  <button type="button" onClick={() => setRascunho(null)} className="px-4 py-2 bg-secondary border border-border font-bold text-xs rounded-xl">
                    Cancelar
                  </button>
                  <button type="button" onClick={salvar} className="px-4 py-2 bg-primary text-primary-foreground font-bold text-xs rounded-xl hover:bg-primary/90">
                    Salvar rotina
                  </button>
                </>
              ) : (
                <button type="button" onClick={fechar} className="px-4 py-2 bg-primary text-primary-foreground font-bold text-xs rounded-xl hover:bg-primary/90 transition-all">
                  Entendi
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
