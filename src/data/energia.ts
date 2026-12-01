/**
 * Energia no padrão dos benchmarks Voltaic: cada cenário vira um número (100 = Iron ... 1200 =
 * Celestial) interpolando o recorde da pessoa entre as notas de corte. A subcategoria fica com o
 * melhor cenário dela, e o geral é resumido em dois números:
 *
 *  - piso: média harmônica das 9 subcategorias. Puxada pela mais fraca, é o nível "garantido".
 *  - teto: média cúbica. Puxada pela mais forte, é até onde a mira já chega.
 *
 * Ex.: subcategorias em 900, 750 e 300 dão piso 519 e teto 732. Quanto maior a distância entre os
 * dois, mais desequilibrado está o treino.
 */

import type { KovaaksRun } from "./store";
import { VOLTAIC, type CenarioBenchmark } from "./voltaic";
import { chaveCenario, SUBS, SUBS_POR_MACRO, type Macro, type Sub } from "./taxonomia";

export const TEMPORADA_ENERGIA = "S5.5";

const RANKS: [number, string][] = [
  [100, "Iron"],
  [200, "Bronze"],
  [300, "Silver"],
  [400, "Gold"],
  [500, "Platinum"],
  [600, "Diamond"],
  [700, "Jade"],
  [800, "Master"],
  [900, "Grandmaster"],
  [1000, "Nova"],
  [1100, "Astra"],
  [1200, "Celestial"],
];

const CHAVES_TEMPORADA = new Set(VOLTAIC.filter((b) => b.temporada === TEMPORADA_ENERGIA).map((b) => chaveCenario(b.nome)));

/** true se o cenário faz parte do benchmark usado na Energia. */
export function ehDoBenchmark(nome: string): boolean {
  return CHAVES_TEMPORADA.has(chaveCenario(nome));
}

export function nomeRank(energia: number): string {
  let nome = "Sem rank";
  for (const [e, n] of RANKS) if (energia >= e) nome = n;
  return nome;
}

/** Energia de um score num cenário de benchmark. */
export function energiaDoScore(b: CenarioBenchmark, score: number): number {
  const l = b.limiares;
  if (!l.length || !(score > 0)) return 0;
  const [e1, s1] = l[0];
  const passo = l.length > 1 ? l[1][0] - e1 : 100;
  if (score < s1) {
    if (b.nivel === "Novice") return Math.round((e1 * score) / s1);
    // Nos níveis acima, abaixo da primeira nota só desce um rank; menos que isso vale o nível de baixo
    const s2 = l.length > 1 ? l[1][1] : s1 * 1.1;
    const e = e1 - (passo * (s1 - score)) / (s2 - s1);
    return e >= e1 - passo ? Math.round(e) : 0;
  }
  for (let i = 0; i < l.length - 1; i++) {
    const [ea, sa] = l[i];
    const [eb, sb] = l[i + 1];
    if (score < sb) return Math.round(ea + ((eb - ea) * (score - sa)) / (sb - sa));
  }
  return l[l.length - 1][0];
}

/** Próxima nota de corte acima do score (para mostrar a meta). */
export function proximaMeta(b: CenarioBenchmark, score: number): { energia: number; score: number } | null {
  const p = b.limiares.find(([, s]) => s > score);
  return p ? { energia: p[0], score: p[1] } : null;
}

export interface EnergiaCenario {
  benchmark: CenarioBenchmark;
  recorde: number;
  energia: number;
  runs: number;
}

export interface EnergiaSub {
  sub: Sub;
  macro: Macro;
  energia: number;
  /** Cenário que deu a energia (o melhor da subcategoria), se houver. */
  melhor: EnergiaCenario | null;
  cenarios: EnergiaCenario[];
}

export interface Recomendacao {
  sub: EnergiaSub;
  cenario: CenarioBenchmark;
  recorde: number;
  meta: { energia: number; score: number } | null;
  motivo: string;
}

export interface Energia {
  subs: EnergiaSub[];
  /** Subcategorias com pelo menos um cenário jogado. */
  medidas: number;
  piso: number;
  teto: number;
  nivel: CenarioBenchmark["nivel"];
  recomendacoes: Recomendacao[];
}

export function mediaHarmonica(v: number[]): number {
  if (!v.length || v.some((x) => x <= 0)) return 0;
  return v.length / v.reduce((s, x) => s + 1 / x, 0);
}

export function mediaCubica(v: number[]): number {
  if (!v.length) return 0;
  return Math.cbrt(v.reduce((s, x) => s + x ** 3, 0) / v.length);
}

function macroDa(sub: Sub): Macro {
  return (Object.keys(SUBS_POR_MACRO) as Macro[]).find((m) => SUBS_POR_MACRO[m].includes(sub)) ?? "Hibrido";
}

/** Nível do benchmark que faz sentido treinar com a energia de piso. */
function nivelPara(piso: number): CenarioBenchmark["nivel"] {
  if (piso >= 800) return "Advanced";
  if (piso >= 400) return "Intermediate";
  return "Novice";
}

export function calcularEnergia(runs: KovaaksRun[]): Energia {
  const benchmarks = VOLTAIC.filter((b) => b.temporada === TEMPORADA_ENERGIA);
  const porChave = new Map(benchmarks.map((b) => [chaveCenario(b.nome), b]));

  const recordes = new Map<string, { recorde: number; runs: number }>();
  for (const r of runs) {
    const k = chaveCenario(r.scenario_name);
    if (!porChave.has(k)) continue;
    const atual = recordes.get(k) ?? { recorde: 0, runs: 0 };
    atual.recorde = Math.max(atual.recorde, r.score);
    atual.runs++;
    recordes.set(k, atual);
  }

  const subs: EnergiaSub[] = SUBS.map((sub) => {
    const cenarios: EnergiaCenario[] = [];
    for (const b of benchmarks) {
      if (b.sub !== sub) continue;
      const r = recordes.get(chaveCenario(b.nome));
      if (r) cenarios.push({ benchmark: b, recorde: r.recorde, runs: r.runs, energia: energiaDoScore(b, r.recorde) });
    }
    const melhor = cenarios.reduce<EnergiaCenario | null>((m, c) => (!m || c.energia > m.energia ? c : m), null);
    return { sub, macro: macroDa(sub), energia: melhor?.energia ?? 0, melhor, cenarios };
  });

  const medidas = subs.filter((s) => s.cenarios.length > 0).length;
  // Piso e teto só com as 9 medidas: subcategoria não jogada vale 0 e zera o piso, o que é verdade
  const valores = subs.map((s) => s.energia);
  const piso = Math.round(mediaHarmonica(valores));
  const teto = Math.round(mediaCubica(valores));
  const positivos = valores.filter((v) => v > 0);
  const nivel = nivelPara(piso > 0 ? piso : positivos.length ? Math.min(...positivos) : 0);

  // Recomendação: as três subcategorias mais fracas, com o cenário do nível certo que menos foi jogado
  const recomendacoes: Recomendacao[] = [...subs]
    .sort((a, b) => a.energia - b.energia)
    .slice(0, 3)
    .map((s) => {
      const nivelSub = s.energia > 0 ? nivelPara(s.energia) : nivel;
      const opcoes = benchmarks.filter((b) => b.sub === s.sub && b.nivel === nivelSub);
      const jogado = (b: CenarioBenchmark) => recordes.get(chaveCenario(b.nome));
      const cenario = [...opcoes].sort((a, b) => (jogado(a)?.runs ?? 0) - (jogado(b)?.runs ?? 0))[0];
      const recorde = jogado(cenario)?.recorde ?? 0;
      const motivo =
        s.cenarios.length === 0
          ? "Você ainda não jogou nenhum cenário dessa subcategoria."
          : `É uma das suas subcategorias mais fracas (${nomeRank(s.energia)}).`;
      // Meta: a nota desse cenário que leva a subcategoria ao próximo rank (não só ao próximo do cenário)
      const alvo = Math.floor(s.energia / 100) * 100 + 100;
      const noAlvo = cenario.limiares.find(([en, sc]) => en >= alvo && sc > recorde);
      const meta = noAlvo ? { energia: noAlvo[0], score: noAlvo[1] } : proximaMeta(cenario, recorde);
      return { sub: s, cenario, recorde, meta, motivo };
    });

  return { subs, medidas, piso, teto, nivel, recomendacoes };
}
