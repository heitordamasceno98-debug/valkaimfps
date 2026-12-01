/**
 * Evolução no tempo, com as salvaguardas do doc de taxonomia:
 *  1. o recorde sozinho engana; junto dele vai a mediana das últimas 10 runs, que mostra o piso
 *     subindo mesmo quando o recorde para;
 *  2. a pontuação é decomposta: precisão (acertos/tiros) em clicking e switching, eficiência de
 *     dano (dano feito/possível) em tracking;
 *  3. a Energia é calculada só dentro de uma temporada de benchmark (hoje, Voltaic S5.5).
 */

import type { ValkData } from "./store";
import { calcularEnergia, ehDoBenchmark, TEMPORADA_ENERGIA } from "./energia";
import { chaveCenario, type Macro } from "./taxonomia";

export interface RunSerie {
  id: number;
  date: string;
  score: number;
  /** Precisão ou eficiência de dano, de 0 a 1, quando o arquivo tem. */
  qualidade: number | null;
}

export interface PontoCenario {
  date: string;
  melhorDoDia: number;
  recorde: number;
  /** Mediana das últimas 10 runs até esse dia. */
  mediana: number;
  /** Mediana da qualidade das últimas 10 runs que têm o dado, em %. */
  qualidade: number | null;
}

export interface Diagnostico {
  tipo: "piso-subindo" | "recorde-novo" | "piso-caindo" | "estavel" | "poucos-dados";
  texto: string;
}

export function mediana(v: number[]): number {
  if (!v.length) return 0;
  const o = [...v].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
}

/** Runs de um cenário (por nome normalizado) nos três programas, em ordem de data. */
export function runsDoCenario(d: ValkData, chave: string, macro: Macro | null): RunSerie[] {
  const usarDano = macro === "Tracking";
  const out: RunSerie[] = [];
  for (const k of d.kovaaks) {
    if (chaveCenario(k.scenario_name) !== chave) continue;
    let q: number | null = null;
    if (usarDano && k.dano_possivel && k.dano_feito != null) q = k.dano_feito / k.dano_possivel;
    else if (k.tiros && k.acertos != null) q = k.acertos / k.tiros;
    out.push({ id: k.id, date: k.date, score: k.score, qualidade: q !== null && q >= 0 && q <= 1 ? q : null });
  }
  for (const a of d.aimlab) {
    if (chaveCenario(a.task_name) !== chave) continue;
    const q = a.accuracy == null ? null : a.accuracy > 1 ? a.accuracy / 100 : a.accuracy;
    out.push({ id: a.id, date: a.date, score: a.score, qualidade: q });
  }
  for (const a of d.aimbeast) {
    if (chaveCenario(a.scenario_name) !== chave) continue;
    const q = a.accuracy == null ? null : a.accuracy > 1 ? a.accuracy / 100 : a.accuracy;
    out.push({ id: a.id, date: a.date, score: a.score, qualidade: q });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
}

const JANELA = 10;

export function serieCenario(runs: RunSerie[]): PontoCenario[] {
  const pontos: PontoCenario[] = [];
  let recorde = 0;
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i];
    recorde = Math.max(recorde, r.score);
    // Fecha o dia na última run dele
    if (runs[i + 1]?.date === r.date) continue;
    const doDia = runs.filter((x) => x.date === r.date);
    const ultimas = runs.slice(Math.max(0, i + 1 - JANELA), i + 1);
    const comQ = runs
      .slice(0, i + 1)
      .filter((x) => x.qualidade !== null)
      .slice(-JANELA)
      .map((x) => x.qualidade as number);
    pontos.push({
      date: r.date,
      melhorDoDia: Math.max(...doDia.map((x) => x.score)),
      recorde,
      mediana: mediana(ultimas.map((x) => x.score)),
      qualidade: comQ.length ? Math.round(mediana(comQ) * 1000) / 10 : null,
    });
  }
  return pontos;
}

function fmt(n: number): string {
  return n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10);
}

/** Compara as 10 runs mais recentes com as 10 anteriores e o recorde de antes. */
export function diagnosticar(runs: RunSerie[]): Diagnostico {
  if (runs.length < JANELA * 2) {
    return { tipo: "poucos-dados", texto: `Com ${JANELA * 2} runs ou mais dá para comparar o seu momento atual com o anterior.` };
  }
  const recentes = runs.slice(-JANELA).map((r) => r.score);
  const anteriores = runs.slice(-JANELA * 2, -JANELA).map((r) => r.score);
  const recordeAntes = Math.max(...runs.slice(0, -JANELA).map((r) => r.score));
  const recordeAgora = Math.max(...recentes, recordeAntes);
  const mAgora = mediana(recentes);
  const mAntes = mediana(anteriores);
  const variacao = mAntes > 0 ? (mAgora - mAntes) / mAntes : 0;

  if (recordeAgora > recordeAntes) {
    return { tipo: "recorde-novo", texto: `Recorde novo nas últimas ${JANELA} runs: ${fmt(recordeAgora)} (antes ${fmt(recordeAntes)}).` };
  }
  if (variacao >= 0.03) {
    return {
      tipo: "piso-subindo",
      texto: `Sem recorde novo, mas a mediana das últimas ${JANELA} runs subiu de ${fmt(mAntes)} para ${fmt(mAgora)}. O seu piso está subindo; o recorde costuma vir depois.`,
    };
  }
  if (variacao <= -0.05) {
    return {
      tipo: "piso-caindo",
      texto: `A mediana das últimas ${JANELA} runs caiu de ${fmt(mAntes)} para ${fmt(mAgora)}. Cansaço, sens nova ou poucas horas de sono costumam explicar.`,
    };
  }
  return { tipo: "estavel", texto: `Mediana estável (${fmt(mAntes)} → ${fmt(mAgora)}) e recorde em ${fmt(recordeAgora)}. Platô: vale variar o cenário da subcategoria.` };
}

/* ─── Energia por semana ─────────────────────────────── */

export interface PontoEnergia {
  semana: string;
  piso: number;
  teto: number;
  medidas: number;
}

function segundaDa(dataISO: string): string {
  const d = new Date(`${dataISO}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Piso e teto no fim de cada semana, com os recordes acumulados até ali (até 52 semanas). */
export function energiaPorSemana(d: ValkData): PontoEnergia[] {
  const runs = [...d.kovaaks].sort((a, b) => a.date.localeCompare(b.date));
  const doBenchmark = runs.filter((r) => ehDoBenchmark(r.scenario_name));
  if (!doBenchmark.length) return [];
  const semanas: string[] = [];
  const ini = new Date(`${segundaDa(doBenchmark[0].date)}T12:00:00`);
  const fim = new Date(`${segundaDa(runs[runs.length - 1].date)}T12:00:00`);
  for (const s = ini; s <= fim; s.setDate(s.getDate() + 7)) semanas.push(s.toISOString().slice(0, 10));
  return semanas.slice(-52).map((semana) => {
    const ate = new Date(`${semana}T12:00:00`);
    ate.setDate(ate.getDate() + 6);
    const limite = ate.toISOString().slice(0, 10);
    const e = calcularEnergia(doBenchmark.filter((r) => r.date <= limite));
    return { semana, piso: e.piso, teto: e.teto, medidas: e.medidas };
  });
}

export { TEMPORADA_ENERGIA };
