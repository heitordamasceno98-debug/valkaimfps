import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TrendingUp, TrendingDown, Minus, Trophy, Info } from "lucide-react";
import type { ValkData } from "@/data/store";
import type { LinhaCenario } from "@/data/analise";
import { diagnosticar, energiaPorSemana, runsDoCenario, serieCenario, TEMPORADA_ENERGIA, type Diagnostico } from "@/data/evolucao";
import { nomeRank } from "@/data/energia";
import { cn } from "@/lib/utils";

// Par validado (contraste, faixa de luminosidade e daltonismo) contra o fundo escuro dos cartões
const COR_A = "#d97706"; // recorde / teto
const COR_B = "#0ea5e9"; // mediana / piso

const cartao = "bg-card border border-border p-5 sm:p-6 rounded-2xl space-y-4";

function dataCurta(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

interface ItemTooltip {
  dataKey: string;
  name: string;
  value: number;
  color: string;
}

function Dica({ active, payload, label, sufixo = "" }: { active?: boolean; payload?: ItemTooltip[]; label?: string; sufixo?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3 py-2 shadow-xl text-xs space-y-1">
      <div className="text-muted-foreground">{label ? dataCurta(label) : ""}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-foreground">
            {p.name}: <strong>{p.value}{sufixo}</strong>
          </span>
        </div>
      ))}
    </div>
  );
}

function Legenda({ itens }: { itens: [string, string][] }) {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
      {itens.map(([cor, nome]) => (
        <span key={nome} className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: cor }} />
          {nome}
        </span>
      ))}
    </div>
  );
}

const eixo = { stroke: "hsl(var(--muted-foreground))", fontSize: 11, tickLine: false, axisLine: false } as const;

const ICONE: Record<Diagnostico["tipo"], typeof TrendingUp> = {
  "recorde-novo": Trophy,
  "piso-subindo": TrendingUp,
  "piso-caindo": TrendingDown,
  estavel: Minus,
  "poucos-dados": Info,
};

/** Evolução de um cenário (recorde x mediana das últimas 10) e da Energia por semana. */
export default function Evolucao({ d, linhas, versao }: { d: ValkData; linhas: LinhaCenario[]; versao: number }) {
  // Cenários com histórico suficiente, do mais jogado para o menos
  const opcoes = linhas.filter((l) => l.runs >= 3).sort((a, b) => b.runs - a.runs);
  const [escolha, setEscolha] = useState<string | null>(null);
  const atual = opcoes.find((l) => `${l.software}|${l.chave}` === escolha) ?? opcoes[0];

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const semanas = useMemo(() => energiaPorSemana(d).filter((s) => s.medidas > 0), [versao]);

  return (
    <section className={cartao}>
      <h2 className="font-bold">Evolução</h2>

      {!atual ? (
        <p className="text-sm text-muted-foreground">Jogue pelo menos 3 runs de um cenário para ver a evolução dele.</p>
      ) : (
        <CenarioEvolucao d={d} linha={atual} opcoes={opcoes} escolher={setEscolha} versao={versao} />
      )}

      {semanas.length >= 2 && (
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-3">
            <h3 className="text-sm font-bold">Energia por semana</h3>
            <span className="text-[11px] text-muted-foreground">Voltaic {TEMPORADA_ENERGIA}, recordes acumulados até o fim de cada semana</span>
          </div>
          <Legenda itens={[[COR_A, "Teto"], [COR_B, "Piso"]]} />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={semanas} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="semana" tickFormatter={dataCurta} {...eixo} minTickGap={24} />
                <YAxis {...eixo} width={44} domain={[0, "auto"]} />
                <Tooltip content={<Dica />} />
                <Line isAnimationActive={false} type="linear" dataKey="teto" name="Teto" stroke={COR_A} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                <Line isAnimationActive={false} type="linear" dataKey="piso" name="Piso" stroke={COR_B} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground">
            Agora: piso {semanas[semanas.length - 1].piso} ({nomeRank(semanas[semanas.length - 1].piso)}), teto{" "}
            {semanas[semanas.length - 1].teto} ({nomeRank(semanas[semanas.length - 1].teto)}). O piso fica em 0 enquanto
            alguma das 9 subcategorias não tiver cenário jogado.
          </p>
        </div>
      )}
    </section>
  );
}

function CenarioEvolucao({
  d,
  linha,
  opcoes,
  escolher,
  versao,
}: {
  d: ValkData;
  linha: LinhaCenario;
  opcoes: LinhaCenario[];
  escolher: (id: string) => void;
  versao: number;
}) {
  const { serie, diag } = useMemo(() => {
    const runs = runsDoCenario(d, linha.chave, linha.classificacao.macro);
    return { serie: serieCenario(runs), diag: diagnosticar(runs) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versao, linha.chave, linha.software, linha.classificacao.macro]);
  const Icone = ICONE[diag.tipo];
  const temQualidade = serie.some((p) => p.qualidade !== null);
  const nomeQualidade = linha.classificacao.macro === "Tracking" ? "Eficiência de dano" : "Precisão";

  return (
    <div className="space-y-3">
      <select
        value={`${linha.software}|${linha.chave}`}
        onChange={(e) => escolher(e.target.value)}
        className="w-full sm:w-auto max-w-full rounded-lg bg-secondary border border-border px-2 py-1.5 text-sm"
        aria-label="Cenário"
      >
        {opcoes.map((l) => (
          <option key={`${l.software}|${l.chave}`} value={`${l.software}|${l.chave}`}>
            {l.nome} ({l.software}, {l.runs} runs)
          </option>
        ))}
      </select>

      <div
        className={cn(
          "flex items-start gap-2 rounded-xl border p-3 text-sm",
          diag.tipo === "piso-caindo" ? "border-amber-500/40 bg-amber-500/5" : "border-border bg-secondary/20",
        )}
      >
        <Icone className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
        <span>{diag.texto}</span>
      </div>

      <Legenda itens={[[COR_A, "Recorde"], [COR_B, "Mediana das últimas 10 runs"]]} />
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={serie} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="date" tickFormatter={dataCurta} {...eixo} minTickGap={24} />
            <YAxis {...eixo} width={52} domain={["auto", "auto"]} />
            <Tooltip content={<Dica />} />
            <Line isAnimationActive={false} type="stepAfter" dataKey="recorde" name="Recorde" stroke={COR_A} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            <Line isAnimationActive={false} type="monotone" dataKey="mediana" name="Mediana (10)" stroke={COR_B} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {temQualidade && (
        <>
          <h3 className="text-sm font-bold pt-1">{nomeQualidade} (mediana das últimas 10 runs)</h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={serie} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" tickFormatter={dataCurta} {...eixo} minTickGap={24} />
                <YAxis {...eixo} width={44} domain={["auto", "auto"]} unit="%" />
                <Tooltip content={<Dica sufixo="%" />} />
                <Line isAnimationActive={false} type="monotone" dataKey="qualidade" name={nomeQualidade} stroke={COR_B} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground">
            {linha.classificacao.macro === "Tracking"
              ? "Dano feito sobre o dano possível: quanto do tempo a mira ficou no alvo."
              : "Acertos sobre tiros: se cair enquanto o score sobe, você está trocando precisão por velocidade."}
          </p>
        </>
      )}
    </div>
  );
}
