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
