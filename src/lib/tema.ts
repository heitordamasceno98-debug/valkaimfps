/**
 * Aparência do site: modo claro/escuro e cor de destaque. É uma preferência deste aparelho
 * (localStorage), não vai para o backup.
 */

export type Modo = "escuro" | "claro" | "sistema";

export const CORES = [
  { id: "vinho", nome: "Vinho", amostra: "hsl(348 83% 49%)" },
  { id: "laranja", nome: "Laranja", amostra: "hsl(24 95% 50%)" },
  { id: "ambar", nome: "Âmbar", amostra: "hsl(38 92% 48%)" },
  { id: "verde", nome: "Verde", amostra: "hsl(142 71% 40%)" },
  { id: "ciano", nome: "Ciano", amostra: "hsl(189 90% 40%)" },
  { id: "azul", nome: "Azul", amostra: "hsl(217 91% 55%)" },
  { id: "roxo", nome: "Roxo", amostra: "hsl(262 83% 58%)" },
  { id: "rosa", nome: "Rosa", amostra: "hsl(330 81% 55%)" },
] as const;
export type Cor = (typeof CORES)[number]["id"];

export interface Tema {
  modo: Modo;
  cor: Cor;
}

const CHAVE = "valkaim-tema";
const ouvintes = new Set<() => void>();

export function temaAtual(): Tema {
  try {
    const t = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as Partial<Tema> | null;
    return {
      modo: t?.modo === "claro" || t?.modo === "sistema" ? t.modo : "escuro",
      cor: CORES.some((c) => c.id === t?.cor) ? (t!.cor as Cor) : "vinho",
    };
  } catch {
    return { modo: "escuro", cor: "vinho" };
  }
}

const escuroDoSistema = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;

export function modoEfetivo(t: Tema = temaAtual()): "escuro" | "claro" {
  if (t.modo === "sistema") return escuroDoSistema() ? "escuro" : "claro";
  return t.modo;
}

export function aplicarTema(t: Tema = temaAtual()) {
  const raiz = document.documentElement;
  raiz.dataset.modo = modoEfetivo(t);
  raiz.dataset.cor = t.cor;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", raiz.dataset.modo === "claro" ? "#f7f4f5" : "#0b0e14");
  ouvintes.forEach((f) => f());
}

export function salvarTema(parcial: Partial<Tema>) {
  const t = { ...temaAtual(), ...parcial };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(t));
  } catch {
    /* sem localStorage: vale só até recarregar */
  }
  aplicarTema(t);
}

export function aoMudarTema(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

/** Aplica o tema salvo e acompanha o sistema quando o modo é "sistema". */
export function iniciarTema() {
  aplicarTema();
  if (typeof matchMedia !== "undefined") {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (temaAtual().modo === "sistema") aplicarTema();
    });
  }
}
