import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { CORES, aoMudarTema, modoEfetivo, salvarTema, temaAtual, type Modo } from "@/lib/tema";
import { cn } from "@/lib/utils";

function useTema() {
  const [t, setT] = useState(temaAtual);
  useEffect(() => aoMudarTema(() => setT(temaAtual())), []);
  return t;
}

/** Botão rápido de sol/lua (barra lateral e topo no celular). */
export function BotaoModo({ className }: { className?: string }) {
  const t = useTema();
  const escuro = modoEfetivo(t) === "escuro";
  return (
    <button
      type="button"
      onClick={() => salvarTema({ modo: escuro ? "claro" : "escuro" })}
      className={cn("p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors", className)}
      aria-label={escuro ? "Mudar para o modo claro" : "Mudar para o modo escuro"}
      title={escuro ? "Modo claro" : "Modo escuro"}
    >
      {escuro ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

const MODOS: { id: Modo; nome: string; Icone: typeof Sun }[] = [
  { id: "escuro", nome: "Escuro", Icone: Moon },
  { id: "claro", nome: "Claro", Icone: Sun },
  { id: "sistema", nome: "Igual ao sistema", Icone: Monitor },
];

/** Escolha completa (Dados e ajustes): modo e cor de destaque. */
export function EscolhaTema() {
  const t = useTema();
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-xs font-semibold">Modo</div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Modo">
          {MODOS.map(({ id, nome, Icone }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={t.modo === id}
              onClick={() => salvarTema({ modo: id })}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors",
                t.modo === id ? "bg-primary text-primary-foreground border-transparent" : "bg-secondary border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <Icone className="w-3.5 h-3.5" /> {nome}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="text-xs font-semibold">Cor de destaque</div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cor de destaque">
          {CORES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={t.cor === c.id}
              onClick={() => salvarTema({ cor: c.id })}
              className={cn(
                "flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors",
                t.cor === c.id ? "border-foreground/60 text-foreground" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: c.amostra }} />
              {c.nome}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">Fica salvo só neste aparelho. Não entra no backup.</p>
    </div>
  );
}
