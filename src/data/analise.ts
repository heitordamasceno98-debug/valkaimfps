/**
 * Junta as runs dos três programas por cenário e aplica a classificação, para a página
 * "Análise de mira". Nada aqui grava dados, exceto `definirClassificacao`.
 */

import { alterar, gravarAgora, type ValkData } from "./store";
import {
  chaveCenario,
  classificar,
  type Classificacao,
  type ClassificacaoManual,
  type Macro,
  type Sinais,
  type Sub,
  type Tag,
} from "./taxonomia";

export type Software = "KovaaK's" | "Aim Lab" | "Aimbeast";

export interface LinhaCenario {
  /** Nome normalizado; é a chave das escolhas manuais. */
  chave: string;
  nome: string;
  software: Software;
  runs: number;
  minutos: number;
  ultima: string;
  melhor: number;
  classificacao: Classificacao;
}

interface RunComum {
  date: string;
  nome: string;
  score: number;
  minutos: number;
  tiros?: number | null;
  kills?: number | null;
}

/** Cenários com runs a partir de `desde` (AAAA-MM-DD), ou de todo o histórico com null. */
export function cenariosNoPeriodo(d: ValkData, desde: string | null): LinhaCenario[] {
  const fontes: [Software, RunComum[]][] = [
    ["KovaaK's", d.kovaaks.map((k) => ({ date: k.date, nome: k.scenario_name, score: k.score, minutos: k.play_time_minutes, tiros: k.tiros, kills: k.kills }))],
    ["Aim Lab", d.aimlab.map((a) => ({ date: a.date, nome: a.task_name, score: a.score, minutos: a.play_time_minutes }))],
    ["Aimbeast", d.aimbeast.map((a) => ({ date: a.date, nome: a.scenario_name, score: a.score, minutos: a.play_time_minutes }))],
  ];

  const linhas: LinhaCenario[] = [];
  for (const [software, runs] of fontes) {
    const grupos = new Map<string, { nome: string; runs: number; minutos: number; ultima: string; melhor: number; sinais: Sinais }>();
    for (const r of runs) {
      if (!r.nome) continue;
      const chave = chaveCenario(r.nome);
      let g = grupos.get(chave);
      if (!g) {
        g = { nome: r.nome.replace(/\s*-\s*RANKED$/i, ""), runs: 0, minutos: 0, ultima: "", melhor: 0, sinais: { tiros: 0, kills: 0 } };
        grupos.set(chave, g);
      }
      // Sinais de execução usam o histórico todo (é uma característica do cenário, não do período)
      if (r.tiros && r.kills) {
        g.sinais.tiros += r.tiros;
        g.sinais.kills += r.kills;
      }
      if (desde && r.date < desde) continue;
      g.runs++;
      g.minutos += Number(r.minutos) || 0;
      if (r.date > g.ultima) g.ultima = r.date;
      if (r.score > g.melhor) g.melhor = r.score;
    }
    for (const [chave, g] of grupos) {
      if (g.runs === 0) continue;
      linhas.push({
        chave,
        nome: g.nome,
        software,
        runs: g.runs,
        minutos: g.minutos,
        ultima: g.ultima,
        melhor: g.melhor,
        classificacao: classificar(g.nome, d.classificacao, software === "KovaaK's" ? g.sinais : undefined),
      });
    }
  }
  return linhas.sort((a, b) => b.minutos - a.minutos || b.runs - a.runs);
}

export interface Volume {
  minutos: number;
  runs: number;
}

export interface Resumo {
  total: Volume;
  porMacro: Map<Macro | "sem", Volume>;
  porSub: Map<Sub, Volume>;
  porTag: Map<Tag, Volume>;
  cenarios: number;
  semClassificacao: number;
}

export function resumir(linhas: LinhaCenario[]): Resumo {
  const soma = <K>(m: Map<K, Volume>, k: K, l: LinhaCenario) => {
    const v = m.get(k) ?? { minutos: 0, runs: 0 };
    v.minutos += l.minutos;
    v.runs += l.runs;
    m.set(k, v);
  };
  const r: Resumo = {
    total: { minutos: 0, runs: 0 },
    porMacro: new Map(),
    porSub: new Map(),
    porTag: new Map(),
    cenarios: linhas.length,
    semClassificacao: 0,
  };
  for (const l of linhas) {
    r.total.minutos += l.minutos;
    r.total.runs += l.runs;
    const c = l.classificacao;
    soma(r.porMacro, c.macro ?? "sem", l);
    if (c.sub) soma(r.porSub, c.sub, l);
    for (const t of c.tags) soma(r.porTag, t, l);
    if (!c.macro) r.semClassificacao++;
  }
  return r;
}

/** Grava (ou apaga, com null) a escolha manual de um cenário. Vai junto no backup. */
export function definirClassificacao(nome: string, manual: ClassificacaoManual | null) {
  const chave = chaveCenario(nome);
  alterar((d) => {
    if (manual) d.classificacao[chave] = manual;
    else delete d.classificacao[chave];
  });
  void gravarAgora();
}

export function formatarMinutos(min: number): string {
  if (min < 1) return min > 0 ? "<1 min" : "0 min";
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h}h ${m}min` : `${h}h`;
}
