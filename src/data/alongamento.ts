/**
 * Rotina de alongamento e fisioterapia do diário. Vem com a sugestão do Valk e a pessoa pode
 * trocar tudo: exercícios, séries e em quais dias cada bloco pós-jogo entra.
 * Fica salva no backup (`alongamento`); `null` = usar a sugestão.
 */

import { alterar, getDados } from "./store";

export interface ItemAlongamento {
  name: string;
  detail: string;
}

export interface BlocoPosJogo {
  titulo: string;
  /** Dias da semana (0 = domingo ... 6 = sábado). */
  dias: number[];
  itens: ItemAlongamento[];
}

export interface RotinaAlongamento {
  pre: ItemAlongamento[];
  /** Dois blocos pós-jogo; dia sem bloco vira descanso ativo. */
  pos: BlocoPosJogo[];
  descanso: string;
}

export function rotinaSugerida(): RotinaAlongamento {
  return {
    pre: [
      { name: "Tendon Glides", detail: "5 repetições cada mão" },
      { name: "Rotações de Punho", detail: "15s cada sentido" },
      { name: "Gyroball (Leve)", detail: "40s mão direita / 30s mão esquerda" },
      { name: "Abertura de dedos ativa", detail: "12 reps suaves" },
    ],
    pos: [
      {
        titulo: "Força",
        dias: [1, 3, 5],
        itens: [
          { name: "Haltere 1kg - Extensão de Punho", detail: "3x15" },
          { name: "Haltere 1kg - Flexão de Punho", detail: "2x15" },
          { name: "Haltere 1kg - Pronação/Supinação", detail: "2x10" },
          { name: "Extensor de Dedos (Elásticos / Fita)", detail: "3x12-15" },
          { name: "Alongamento Flexores + Extensores", detail: "30s cada" },
        ],
      },
      {
        titulo: "Recuperação",
        dias: [2, 4, 6],
        itens: [
          { name: "Alongamento Prayer / Reverse Prayer", detail: "30s" },
          { name: "Deslizamento do Nervo Mediano", detail: "5 repetições suaves" },
          { name: "Sacudir as mãos e descompressão", detail: "Soltura total" },
        ],
      },
    ],
    descanso: "Descompressão articular suave, hidratação e descanso completo da musculatura.",
  };
}

/** Confere um valor vindo de backup; devolve null se não servir. */
export function rotinaValida(v: unknown): RotinaAlongamento | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Partial<RotinaAlongamento>;
  const itens = (l: unknown): ItemAlongamento[] =>
    Array.isArray(l) ? l.filter((i) => i && typeof i === "object").map((i) => ({ name: String(i.name ?? ""), detail: String(i.detail ?? "") })) : [];
  if (!Array.isArray(r.pre) || !Array.isArray(r.pos)) return null;
  return {
    pre: itens(r.pre),
    pos: r.pos.slice(0, 2).map((b) => ({
      titulo: String(b?.titulo ?? "Pós-jogo"),
      dias: Array.isArray(b?.dias) ? b.dias.map(Number).filter((n) => n >= 0 && n <= 6) : [],
      itens: itens(b?.itens),
    })),
    descanso: String(r.descanso ?? ""),
  };
}

export function rotinaAtual(): RotinaAlongamento {
  return getDados().alongamento ?? rotinaSugerida();
}

export function salvarRotina(r: RotinaAlongamento | null) {
  alterar((d) => {
    d.alongamento = r;
  });
}
