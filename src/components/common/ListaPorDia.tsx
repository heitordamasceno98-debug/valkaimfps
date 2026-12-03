import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const PERIODOS_HISTORICO = [
  { dias: 7, nome: "7 dias" },
  { dias: 30, nome: "30 dias" },
  { dias: 90, nome: "90 dias" },
  { dias: 365, nome: "1 ano" },
  { dias: 0, nome: "Tudo" },
] as const;

/** Data ISO (AAAA-MM-DD) de N dias atrás, no fuso do aparelho. */
export function inicioDoPeriodo(dias: number): string {
  if (!dias) return "";
  const d = new Date();
  d.setDate(d.getDate() - (dias - 1));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function rotuloDoDia(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  const data = new Date(a, m - 1, d);
  const hoje = new Date();
  const ontem = new Date();
  ontem.setDate(hoje.getDate() - 1);
  const mesmo = (x: Date) => x.getFullYear() === a && x.getMonth() === m - 1 && x.getDate() === d;
  const base = data.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
  if (mesmo(hoje)) return `Hoje · ${base}`;
  if (mesmo(ontem)) return `Ontem · ${base}`;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/**
 * Lista agrupada por dia: cada dia aparece recolhido, com um resumo, e abre para mostrar as entradas.
 * Os itens já chegam filtrados pelo período e ordenados do mais novo para o mais antigo.
 */
export default function ListaPorDia<T extends { id: number; date: string }>({
  itens,
  resumo,
  renderItem,
  vazio,
}: {
  itens: T[];
  resumo: (doDia: T[]) => string;
  renderItem: (item: T) => ReactNode;
  vazio: string;
}) {
  const dias = useMemo(() => {
    const mapa = new Map<string, T[]>();
    for (const i of itens) {
      const lista = mapa.get(i.date);
      if (lista) lista.push(i);
      else mapa.set(i.date, [i]);
    }
    return [...mapa.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [itens]);
  const [abertos, setAbertos] = useState<Set<string>>(new Set());

  if (dias.length === 0) return <div className="text-center p-10 text-muted-foreground">{vazio}</div>;

  const alternar = (dia: string) =>
    setAbertos((s) => {
      const n = new Set(s);
      if (n.has(dia)) n.delete(dia);
      else n.add(dia);
      return n;
    });
  const todosAbertos = dias.every(([dia]) => abertos.has(dia));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          {dias.length} dia(s) · {itens.length} registro(s)
        </span>
        <button
          onClick={() => setAbertos(todosAbertos ? new Set() : new Set(dias.map(([dia]) => dia)))}
          className="font-semibold hover:text-foreground"
        >
          {todosAbertos ? "Recolher todos" : "Expandir todos"}
        </button>
      </div>
      {dias.map(([dia, doDia]) => {
        const aberto = abertos.has(dia);
        return (
          <div key={dia} className="bg-card border border-border rounded-xl overflow-hidden">
            <button
              onClick={() => alternar(dia)}
              aria-expanded={aberto}
              className={cn(
                "w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/40",
                aberto && "border-b border-border bg-secondary/20",
              )}
            >
              <span className="flex items-center gap-2 font-semibold text-sm">
                {aberto ? <ChevronDown className="w-4 h-4 text-primary" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                {rotuloDoDia(dia)}
              </span>
              <span className="text-xs text-muted-foreground text-right">{resumo(doDia)}</span>
            </button>
            {aberto && <div className="p-2 space-y-2">{doDia.map((i) => renderItem(i))}</div>}
          </div>
        );
      })}
    </div>
  );
}
