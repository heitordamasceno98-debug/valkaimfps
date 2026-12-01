import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Crosshair, HelpCircle, Pencil, RotateCcw, Search, X, Check } from "lucide-react";
import Header from "@/components/layout/Header";
import Evolucao from "@/components/analise/Evolucao";
import { aoMudar, getDados, hojeISO } from "@/data/store";
import { cenariosNoPeriodo, definirClassificacao, formatarMinutos, resumir, type LinhaCenario, type Volume } from "@/data/analise";
import {
  DESCRICAO_SUB,
  MACROS,
  NOME_FONTE,
  NOME_MACRO,
  SUBS_POR_MACRO,
  TAGS,
  type Macro,
  type Sub,
  type Tag,
} from "@/data/taxonomia";
import { cn } from "@/lib/utils";
import { calcularEnergia, nomeRank, TEMPORADA_ENERGIA, type Energia } from "@/data/energia";

const PERIODOS = [
  { dias: 7, nome: "7 dias" },
  { dias: 30, nome: "30 dias" },
  { dias: 90, nome: "90 dias" },
  { dias: 0, nome: "Tudo" },
] as const;

const COR_MACRO: Record<Macro | "sem", { barra: string; texto: string; borda: string }> = {
  Clicking: { barra: "bg-amber-400", texto: "text-amber-300", borda: "border-amber-400/40" },
  Tracking: { barra: "bg-sky-400", texto: "text-sky-300", borda: "border-sky-400/40" },
  Switching: { barra: "bg-violet-400", texto: "text-violet-300", borda: "border-violet-400/40" },
  Hibrido: { barra: "bg-emerald-400", texto: "text-emerald-300", borda: "border-emerald-400/40" },
  sem: { barra: "bg-muted-foreground/50", texto: "text-muted-foreground", borda: "border-border" },
};

function desde(dias: number): string | null {
  if (!dias) return null;
  const d = new Date();
  d.setDate(d.getDate() - (dias - 1));
  return hojeISO(d);
}

function pct(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

const cartao = "bg-card border border-border p-5 sm:p-6 rounded-2xl space-y-4";

export default function AimAnalysis() {
  // `versao` muda a cada alteração nos dados; os cálculos pesados só refazem quando ela muda
  const [versao, tick] = useState(0);
  useEffect(() => aoMudar(() => tick((n) => n + 1)), []);

  const [periodo, setPeriodo] = useState<number>(30);
  const [busca, setBusca] = useState("");
  const [soSem, setSoSem] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  const d = getDados();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const energia = useMemo(() => calcularEnergia(d.kovaaks), [versao]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const todas = useMemo(() => cenariosNoPeriodo(d, null), [versao]);
  // Recalcula a cada mudança nos dados (o objeto é mutável, então não dá pra memorizar por referência)
  const linhas = cenariosNoPeriodo(d, desde(periodo));
  const r = resumir(linhas);
  const fila = linhas.filter((l) => !l.classificacao.macro && l.classificacao.fonte === "nenhuma");

  const filtradas = linhas.filter(
    (l) => (!soSem || !l.classificacao.macro) && (!busca || l.nome.toLowerCase().includes(busca.toLowerCase())),
  );
  const minutosClassificados = r.total.minutos - (r.porMacro.get("sem")?.minutos ?? 0);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <Header title="Análise de mira" subtitle="Onde vai o seu tempo de treino, por tipo de mira" />

      <div className="p-4 sm:p-6 max-w-5xl space-y-6">
        <SecaoEnergia e={energia} />
        {todas.length > 0 && <Evolucao d={d} linhas={todas} versao={versao} />}

        {/* Período */}
        <div className="flex flex-wrap items-center gap-2">
          {PERIODOS.map((p) => (
            <button
              key={p.dias}
              onClick={() => setPeriodo(p.dias)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors",
                periodo === p.dias
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary/40 text-muted-foreground border-border hover:text-foreground",
              )}
            >
              {p.nome}
            </button>
          ))}
        </div>

        {linhas.length === 0 ? (
          <div className={cn(cartao, "text-center py-14")}>
            <Crosshair className="h-10 w-10 mx-auto text-primary" />
            <h2 className="text-lg font-semibold">Nenhuma run nesse período</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Importe suas runs do KovaaK's, Aim Lab ou Aimbeast em{" "}
              <Link to="/settings" className="text-primary underline">
                Dados e ajustes
              </Link>{" "}
              e elas aparecem aqui separadas por tipo de mira.
            </p>
          </div>
        ) : (
          <>
            {/* Resumo */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Numero rotulo="Tempo de mira" valor={formatarMinutos(r.total.minutos)} />
              <Numero rotulo="Runs" valor={String(r.total.runs)} />
              <Numero rotulo="Cenários" valor={String(r.cenarios)} />
              <Numero rotulo="Tempo classificado" valor={`${pct(minutosClassificados, r.total.minutos)}%`} />
            </div>

            {/* Macro */}
            <section className={cartao}>
              <h2 className="font-bold">Onde vai o seu tempo</h2>
              <div className="space-y-3">
                {[...MACROS, "sem" as const].map((m) => {
                  const v = r.porMacro.get(m);
                  if (m === "Hibrido" && !v) return null;
                  if (m === "sem" && !v) return null;
                  return (
                    <Barra
                      key={m}
                      nome={m === "sem" ? "Sem classificação" : NOME_MACRO[m]}
                      volume={v}
                      total={r.total.minutos}
                      cor={COR_MACRO[m]}
                    />
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Conta o tempo das runs importadas. Minutos de Aim Lab ou Aimbeast lançados à mão no dia não têm cenário e
                ficam de fora.
              </p>
            </section>

            {/* Subcategorias */}
            <section className={cartao}>
              <h2 className="font-bold">Subcategorias</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(["Clicking", "Tracking", "Switching"] as const).map((m) => (
                  <div key={m} className="space-y-2">
                    <div className={cn("text-xs font-bold uppercase tracking-wider", COR_MACRO[m].texto)}>{m}</div>
                    {SUBS_POR_MACRO[m].map((s) => {
                      const v = r.porSub.get(s);
                      const totalMacro = r.porMacro.get(m)?.minutos ?? 0;
                      return (
                        <div
                          key={s}
                          className={cn(
                            "rounded-xl border p-3",
                            v ? COR_MACRO[m].borda : "border-dashed border-border",
                          )}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-sm">{s}</span>
                            <span className={cn("text-xs", v ? "text-foreground" : "text-muted-foreground")}>
                              {v ? formatarMinutos(v.minutos) : "nada treinado"}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">{DESCRICAO_SUB[s]}</div>
                          {v && totalMacro > 0 && (
                            <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div className={cn("h-full", COR_MACRO[m].barra)} style={{ width: `${pct(v.minutos, totalMacro)}%` }} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              {r.porTag.size > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {[...r.porTag].map(([t, v]) => (
                    <span key={t} className="text-xs rounded-lg bg-secondary/60 px-2.5 py-1">
                      {t}: <strong>{formatarMinutos(v.minutos)}</strong>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Fila */}
            {fila.length > 0 && (
              <section className={cn(cartao, "border-amber-500/30")}>
                <div className="flex items-start gap-2">
                  <HelpCircle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-bold">
                      {fila.length} cenário{fila.length > 1 ? "s" : ""} sem classificação
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      O app não reconheceu esses nomes. Escolha o tipo de mira de cada um; a escolha vai junto no seu backup.
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {fila.slice(0, 8).map((l) => (
                    <LinhaFila key={`${l.software}|${l.chave}`} l={l} />
                  ))}
                  {fila.length > 8 && (
                    <button onClick={() => setSoSem(true)} className="text-xs text-primary underline">
                      Ver todos os {fila.length} na lista abaixo
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Lista completa */}
            <section className={cartao}>
              <div className="flex flex-wrap items-center gap-3 justify-between">
                <h2 className="font-bold">Cenários</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <input type="checkbox" checked={soSem} onChange={(e) => setSoSem(e.target.checked)} />
                    Só sem classificação
                  </label>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                    <input
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      placeholder="Buscar"
                      className="pl-8 pr-3 py-1.5 rounded-xl bg-secondary/40 border border-border text-sm w-40"
                    />
                  </div>
                </div>
              </div>
              <div className="divide-y divide-border">
                {filtradas.map((l) => {
                  const id = `${l.software}|${l.chave}`;
                  return editando === id ? (
                    <Editor key={id} l={l} fechar={() => setEditando(null)} />
                  ) : (
                    <LinhaLista key={id} l={l} editar={() => setEditando(id)} />
                  );
                })}
                {filtradas.length === 0 && <div className="py-6 text-sm text-muted-foreground text-center">Nada encontrado.</div>}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-4">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{rotulo}</div>
      <div className="text-xl font-bold mt-1">{valor}</div>
    </div>
  );
}

function Barra({ nome, volume, total, cor }: { nome: string; volume?: Volume; total: number; cor: (typeof COR_MACRO)[Macro] }) {
  const p = pct(volume?.minutos ?? 0, total);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className={cn("font-semibold", cor.texto)}>{nome}</span>
        <span className="text-xs text-muted-foreground">
          {volume ? `${formatarMinutos(volume.minutos)} · ${volume.runs} run${volume.runs > 1 ? "s" : ""} · ` : ""}
          <strong className="text-foreground">{p}%</strong>
        </span>
      </div>
      <div className="mt-1.5 h-2.5 rounded-full bg-secondary overflow-hidden">
        <div className={cn("h-full rounded-full", cor.barra)} style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}

function Selo({ l }: { l: LinhaCenario }) {
  const c = l.classificacao;
  const m = c.macro ?? "sem";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={cn("text-xs font-semibold rounded-lg border px-2 py-0.5", COR_MACRO[m].borda, COR_MACRO[m].texto)}>
        {c.macro ? NOME_MACRO[c.macro] : "Sem classificação"}
        {c.sub ? ` · ${c.sub}` : ""}
      </span>
      {c.tags.map((t) => (
        <span key={t} className="text-[11px] rounded-md bg-secondary/60 px-1.5 py-0.5">
          {t}
        </span>
      ))}
      {c.macro && <span className="text-[11px] text-muted-foreground">({NOME_FONTE[c.fonte]})</span>}
    </div>
  );
}

function LinhaLista({ l, editar }: { l: LinhaCenario; editar: () => void }) {
  return (
    <div className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="font-medium text-sm break-words">{l.nome}</div>
        <div className="text-[11px] text-muted-foreground">
          {l.software} · {l.runs} run{l.runs > 1 ? "s" : ""} · {formatarMinutos(l.minutos)} · melhor {l.melhor}
        </div>
      </div>
      <div className="flex items-center gap-2 justify-between sm:justify-end">
        <Selo l={l} />
        <button
          onClick={editar}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
          aria-label={`Mudar a categoria de ${l.nome}`}
          title="Mudar a categoria"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/** Escolha rápida na fila: um toque na macro, depois a subcategoria (opcional). */
function LinhaFila({ l }: { l: LinhaCenario }) {
  const [macro, setMacro] = useState<Macro | null>(null);
  const salvar = (m: Macro, sub: Sub | null) => definirClassificacao(l.nome, { macro: m, sub, tags: l.classificacao.tags });
  return (
    <div className="rounded-xl border border-border p-3 space-y-2">
      <div className="text-sm font-medium break-words">
        {l.nome} <span className="text-[11px] text-muted-foreground">({l.software}, {formatarMinutos(l.minutos)})</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {!macro
          ? MACROS.map((m) => (
              <button
                key={m}
                onClick={() => (m === "Hibrido" ? salvar(m, null) : setMacro(m))}
                className={cn("px-2.5 py-1 rounded-lg border text-xs font-semibold", COR_MACRO[m].borda, COR_MACRO[m].texto)}
              >
                {NOME_MACRO[m]}
              </button>
            ))
          : (
            <>
              {SUBS_POR_MACRO[macro].map((s) => (
                <button
                  key={s}
                  onClick={() => salvar(macro, s)}
                  className={cn("px-2.5 py-1 rounded-lg border text-xs font-semibold", COR_MACRO[macro].borda, COR_MACRO[macro].texto)}
                >
                  {s}
                </button>
              ))}
              <button onClick={() => salvar(macro, null)} className="px-2.5 py-1 rounded-lg border border-border text-xs">
                Não sei a subcategoria
              </button>
              <button onClick={() => setMacro(null)} className="px-2 py-1 text-xs text-muted-foreground">
                Voltar
              </button>
            </>
          )}
      </div>
    </div>
  );
}

function Editor({ l, fechar }: { l: LinhaCenario; fechar: () => void }) {
  const c = l.classificacao;
  const [macro, setMacro] = useState<Macro | null>(c.macro);
  const [sub, setSub] = useState<Sub | null>(c.sub);
  const [tags, setTags] = useState<Tag[]>(c.tags);

  const salvar = () => {
    definirClassificacao(l.nome, { macro, sub: macro ? sub : null, tags });
    fechar();
  };
  const automatico = () => {
    definirClassificacao(l.nome, null);
    fechar();
  };

  const opcoes = macro ? SUBS_POR_MACRO[macro] : [];
  return (
    <div className="py-3 space-y-3">
      <div className="font-medium text-sm break-words">{l.nome}</div>
      <div className="flex flex-wrap gap-3">
        <label className="text-xs space-y-1">
          <span className="block text-muted-foreground">Tipo de mira</span>
          <select
            value={macro ?? ""}
            onChange={(e) => {
              const m = (e.target.value || null) as Macro | null;
              setMacro(m);
              if (!m || !SUBS_POR_MACRO[m].includes(sub as Sub)) setSub(null);
            }}
            className="rounded-lg bg-secondary border border-border px-2 py-1.5 text-sm"
          >
            <option value="">Sem classificação</option>
            {MACROS.map((m) => (
              <option key={m} value={m}>
                {NOME_MACRO[m]}
              </option>
            ))}
          </select>
        </label>
        {opcoes.length > 0 && (
          <label className="text-xs space-y-1">
            <span className="block text-muted-foreground">Subcategoria</span>
            <select
              value={sub ?? ""}
              onChange={(e) => setSub((e.target.value || null) as Sub | null)}
              className="rounded-lg bg-secondary border border-border px-2 py-1.5 text-sm"
            >
              <option value="">Não sei</option>
              {opcoes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {TAGS.map((t) => {
          const on = tags.includes(t);
          return (
            <button
              key={t}
              onClick={() => setTags(on ? tags.filter((x) => x !== t) : [...tags, t])}
              className={cn(
                "px-2 py-0.5 rounded-md text-xs border",
                on ? "bg-primary/20 border-primary/50 text-foreground" : "border-border text-muted-foreground",
              )}
            >
              {t}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={salvar} className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1">
          <Check className="h-3.5 w-3.5" /> Salvar
        </button>
        {c.fonte === "manual" && (
          <button onClick={automatico} className="px-3 py-1.5 rounded-xl border border-border text-xs flex items-center gap-1">
            <RotateCcw className="h-3.5 w-3.5" /> Voltar ao automático
          </button>
        )}
        <button onClick={fechar} className="px-3 py-1.5 rounded-xl text-xs text-muted-foreground flex items-center gap-1">
          <X className="h-3.5 w-3.5" /> Cancelar
        </button>
      </div>
    </div>
  );
}

/* ─── Energia (benchmark Voltaic) ─────────────────────── */

function SecaoEnergia({ e }: { e: Energia }) {
  if (e.medidas === 0) {
    const iniciais = e.recomendacoes.map((r) => r.cenario.nome);
    return (
      <section className={cartao}>
        <h2 className="font-bold">Energia</h2>
        <p className="text-sm text-muted-foreground">
          A Energia compara seus recordes com as notas de corte dos benchmarks Voltaic {TEMPORADA_ENERGIA} e mostra onde a sua
          mira está forte e fraca. Jogue pelo menos um cenário do benchmark (no KovaaK's) para ela aparecer. Bons para começar:{" "}
          {iniciais.join(", ")}.
        </p>
      </section>
    );
  }

  const distancia = e.teto - e.piso;
  return (
    <section className={cartao}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold">Energia</h2>
        <span className="text-[11px] text-muted-foreground">
          Recordes de todo o histórico nos benchmarks Voltaic {TEMPORADA_ENERGIA}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border p-4">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Piso</div>
          <div className="text-2xl font-bold">{e.piso}</div>
          <div className="text-xs text-muted-foreground">
            {e.piso > 0 ? nomeRank(e.piso) : `faltam ${9 - e.medidas} subcategoria${9 - e.medidas > 1 ? "s" : ""}`}
          </div>
        </div>
        <div className="rounded-xl border border-border p-4">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Teto</div>
          <div className="text-2xl font-bold">{e.teto}</div>
          <div className="text-xs text-muted-foreground">{nomeRank(e.teto)}</div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        O piso é puxado pela sua subcategoria mais fraca; o teto, pela mais forte.
        {e.piso > 0 && e.teto / e.piso > 1.25
          ? ` A distância de ${distancia} pontos mostra um treino desequilibrado: subir as fracas rende mais que empurrar as fortes.`
          : e.piso > 0
            ? " Os dois estão perto: sua mira está equilibrada."
            : " Enquanto alguma subcategoria estiver sem cenário jogado, o piso fica em 0."}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(["Clicking", "Tracking", "Switching"] as const).map((m) => (
          <div key={m} className="space-y-2">
            <div className={cn("text-xs font-bold uppercase tracking-wider", COR_MACRO[m].texto)}>{m}</div>
            {e.subs
              .filter((s) => s.macro === m)
              .map((s) => (
                <div key={s.sub} className="rounded-xl border border-border p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-sm">{s.sub}</span>
                    <span className={cn("text-sm font-bold", s.energia ? "text-foreground" : "text-muted-foreground")}>
                      {s.energia || "—"}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {s.melhor ? `${nomeRank(s.energia)} · ${s.melhor.benchmark.nome} (${s.melhor.recorde})` : "nenhum cenário jogado"}
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div className={cn("h-full", COR_MACRO[m].barra)} style={{ width: `${Math.min(100, (s.energia / 1200) * 100)}%` }} />
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">Treine agora</h3>
        {e.recomendacoes.map((r) => (
          <div key={r.sub.sub} className="rounded-xl border border-primary/30 bg-primary/5 p-3">
            <div className="text-sm">
              <strong>{r.sub.sub}</strong> <span className="text-muted-foreground">({r.sub.macro})</span>: {r.cenario.nome}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {r.motivo}{" "}
              {r.meta
                ? r.recorde > 0
                  ? `Seu recorde aqui é ${r.recorde}; com ${r.meta.score} a subcategoria chega a ${nomeRank(r.meta.energia)}.`
                  : `Meta: ${r.meta.score} pontos leva a subcategoria a ${nomeRank(r.meta.energia)}.`
                : "Você já passou da última nota desse cenário."}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
