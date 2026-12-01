import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Horas decimais de sono -> "7h30", "8h". */
export function formatarSono(horas: number | null | undefined): string {
  if (horas === null || horas === undefined || !(horas > 0)) return "-";
  const total = Math.round(horas * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** Horas e minutos -> horas decimais (o formato salvo no diário). */
export function horasDeSono(h: number, m: number): number {
  return Math.round((h + m / 60) * 10000) / 10000;
}
