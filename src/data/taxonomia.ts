/**
 * Classifica cenários de mira em categorias, seguindo a "Taxonomia de Cenários de Mira":
 *
 *  Camada 1: macro exclusiva (Clicking, Tracking, Switching ou Híbrido) e a subcategoria
 *            no padrão Voltaic S5 (Dynamic, Static, Linear, Precise, Reactive, Control,
 *            Speed, Evasive, Stability).
 *  Camada 2: etiquetas que podem se somar (Reflex, Pokeball, Nevermiss, Strafe, ...).
 *
 * A ordem de decisão (cascata) é:
 *  1. o que a pessoa escolheu à mão (fica salvo no backup, em `classificacao`);
 *  2. o dicionário de benchmarks (Voltaic);
 *  3. palavras no nome do cenário;
 *  4. sinais da própria run do KovaaK's (tiros por kill), só para a macro, quando o nome não diz nada;
 *  5. se nada bater, fica "sem classificação" e aparece na fila para a pessoa decidir.
 */

import { VOLTAIC, type CenarioBenchmark } from "./voltaic";

export const MACROS = ["Clicking", "Tracking", "Switching", "Hibrido"] as const;
export type Macro = (typeof MACROS)[number];

export const SUBS_POR_MACRO: Record<Macro, readonly Sub[]> = {
  Clicking: ["Dynamic", "Static", "Linear"],
  Tracking: ["Precise", "Reactive", "Control"],
  Switching: ["Speed", "Evasive", "Stability"],
  Hibrido: [],
};
export const SUBS = ["Dynamic", "Static", "Linear", "Precise", "Reactive", "Control", "Speed", "Evasive", "Stability"] as const;
export type Sub = (typeof SUBS)[number];

export const TAGS = ["Reflex", "Pokeball", "Nevermiss", "Strafe", "Adaptativo", "Por tempo"] as const;
export type Tag = (typeof TAGS)[number];

export const NOME_MACRO: Record<Macro, string> = {
  Clicking: "Clicking",
  Tracking: "Tracking",
  Switching: "Switching",
  Hibrido: "Híbrido",
};

/** Uma linha curta do que cada subcategoria treina, para mostrar na tela. */
export const DESCRICAO_SUB: Record<Sub, string> = {
  Dynamic: "alvos que se movem, clique no tempo certo",
  Static: "alvos parados, flick rápido e preciso",
  Linear: "alvos em trajetória previsível",
  Precise: "acompanhar alvo liso, sem tremer",
  Reactive: "reagir a mudanças bruscas de direção",
  Control: "manter a mira em alvo errático",
  Speed: "trocar de alvo rápido",
  Evasive: "trocar entre alvos que fogem",
  Stability: "trocar sem perder o controle",
};

/** Escolha manual guardada no backup. `macro: null` = a pessoa marcou que não quer classificar. */
export interface ClassificacaoManual {
  macro: Macro | null;
  sub?: Sub | null;
  tags?: Tag[];
}

export type Fonte = "manual" | "benchmark" | "sinais" | "nome" | "nenhuma";

export interface Classificacao {
  macro: Macro | null;
  sub: Sub | null;
  tags: Tag[];
  fonte: Fonte;
  benchmark?: CenarioBenchmark;
}

/** Sinais de execução somados das runs de um cenário (por enquanto, só KovaaK's). */
export interface Sinais {
  tiros: number;
  kills: number;
}

/** Nome comparável: minúsculas, sem acento, espaços simples, sem o " - RANKED" do Aimbeast. */
const cacheChave = new Map<string, string>();

export function chaveCenario(nome: string): string {
  const c = cacheChave.get(nome);
  if (c !== undefined) return c;
  const k = calcularChave(nome);
  if (cacheChave.size < 20000) cacheChave.set(nome, k);
  return k;
}

function calcularChave(nome: string): string {
  return nome
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s*-\s*ranked$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "VT Pasu Intermediate S5" -> "pasu": o cenário-base sem prefixo, nível e temporada. */
function nucleoVT(chave: string): string | null {
  if (!chave.startsWith("vt ")) return null;
  return chave
    .slice(3)
    .replace(/\s+s\d+(\.\d+)?$/, "")
    .replace(/\s+(novice|intermediate|advanced)$/, "")
    .trim();
}

const POR_NOME = new Map<string, CenarioBenchmark>();
const POR_NUCLEO = new Map<string, CenarioBenchmark>();
for (const b of VOLTAIC) {
  const k = chaveCenario(b.nome);
  // A S5.5 vem antes no dicionário e tem prioridade
  if (!POR_NOME.has(k)) POR_NOME.set(k, b);
  const n = nucleoVT(k);
  if (n && !POR_NUCLEO.has(n)) POR_NUCLEO.set(n, b);
}

export function benchmarkDe(nome: string): CenarioBenchmark | undefined {
  return POR_NOME.get(chaveCenario(nome));
}

/* ─── Palavras no nome ───────────────────────────────── */

interface Regra {
  re: RegExp;
  macro: Macro;
  sub?: Sub;
}

// A primeira que bater vence. Switching vem antes porque "ControlTS" e "domiSwitch"
// também têm palavras de tracking e clicking.
const REGRAS: Regra[] = [
  { re: /control ?ts|penta ?bounce|bean ?ts/, macro: "Switching", sub: "Stability" },
  { re: /avasive ?ts|drift ?ts|fly ?ts|waldo/, macro: "Switching", sub: "Evasive" },
  { re: /dot ?ts|vox ?ts|vox ?target ?switch|eddie ?ts|domi ?switch|kin ?ts|psalm ?ts|berry ?ts|static ?switching|switching ?vox/, macro: "Switching", sub: "Speed" },
  { re: /switch|\bts\b|target ?swap/, macro: "Switching" },

  // Regras conferidas pelo Valk (01/12)
  { re: /floating ?dots/, macro: "Clicking", sub: "Dynamic" },
  { re: /\bmini\b/, macro: "Clicking", sub: "Static" },
  { re: /anti ?centering/, macro: "Tracking", sub: "Reactive" },
  { re: /mini ?phase/, macro: "Tracking", sub: "Control" },

  { re: /\b\d+w\d+t|\bww\d+t|\b1 ?wall|gridshot|sixshot|microshot|spidershot|tile ?frenzy|small ?flicks|\bstatic\b/, macro: "Clicking", sub: "Static" },
  { re: /floating ?heads|frogtagon|\blinear\b/, macro: "Clicking", sub: "Linear" },
  // B180T/B90TI são as versões de tracking do Bounce 180 / 90
  { re: /\bb180t|\bb90t|long strafes|fast strafes/, macro: "Tracking", sub: "Reactive" },
  { re: /pasu|popcorn|bounce ?shot|\bb180\b|bounce ?180|cat ?click|sky ?click|domi ?click|motionshot|\bdynamic\b|\bdyn/, macro: "Clicking", sub: "Dynamic" },

  { re: /raw ?control|raw ?mouse ?control/, macro: "Tracking", sub: "Control" },
  { re: /smooth|whisphere|\bpgti?\b|snake ?track|\bprecise\b|precise ?orb|circle ?track|\bcentering\b/, macro: "Tracking", sub: "Precise" },
  { re: /control|flower|leap ?strafe/, macro: "Tracking", sub: "Control" },
  { re: /\bair\b|aether|ground|plaza|angelic|celestial|spectral|\breactive\b|strafe ?track|plink|invincible/, macro: "Tracking", sub: "Reactive" },
  { re: /track|sphere/, macro: "Tracking" },

  { re: /click|flick|shot|reflex|one ?taps?/, macro: "Clicking" },
];

// Depois das regras de switching e antes das outras, entra a checagem de palavra terminada em "ts"
const ANTES_DE_TS = REGRAS[4]; // a primeira regra depois das de switching

// Palavras que terminam em "ts" mas não são target switching
const NAO_TS = new Set(["targets", "shots", "bots", "hits", "points", "sets", "its", "lights", "nights", "heads", "dots", "spots"]);

function porNome(chave: string): { macro: Macro; sub?: Sub } | null {
  for (const r of REGRAS) {
    if (r === ANTES_DE_TS) {
      // "aviaTS", "FloatTS Angelic": palavra terminando em ts costuma ser target switching
      for (const p of chave.split(/[^a-z0-9]+/)) {
        if (p.length >= 5 && p.endsWith("ts") && !/\d/.test(p) && !NAO_TS.has(p) && !p.endsWith("dots")) return { macro: "Switching" };
      }
    }
    if (r.re.test(chave)) return { macro: r.macro, sub: r.sub };
  }
  return null;
}

const REGRAS_TAG: [RegExp, Tag][] = [
  [/reflex/, "Reflex"],
  [/pokeball/, "Pokeball"],
  [/never ?miss/, "Nevermiss"],
  [/strafe|strafing|movement|moving|anti ?centering|mini ?phase/, "Strafe"],
  [/adaptive|adaptativ/, "Adaptativo"],
  [/timed|time ?trial/, "Por tempo"],
];

export function tagsDoNome(nome: string): Tag[] {
  const k = chaveCenario(nome);
  return REGRAS_TAG.filter(([re]) => re.test(k)).map(([, t]) => t);
}

/** Tiros por kill: perto de 1 é clique único; muitos tiros por kill é arma automática (tracking). */
export function macroPorSinais(s: Sinais | undefined): Macro | null {
  if (!s || s.kills < 3 || s.tiros <= 0) return null;
  const porKill = s.tiros / s.kills;
  if (porKill <= 3) return "Clicking";
  if (porKill >= 15) return "Tracking";
  return null;
}

/* ─── Cascata ────────────────────────────────────────── */

export function classificar(
  nome: string,
  manual: Record<string, ClassificacaoManual> | undefined,
  sinais?: Sinais,
): Classificacao {
  const chave = chaveCenario(nome);
  const tagsNome = tagsDoNome(nome);

  const m = manual?.[chave];
  if (m) {
    return { macro: m.macro, sub: m.macro ? (m.sub ?? null) : null, tags: m.tags ?? tagsNome, fonte: "manual" };
  }

  const b = POR_NOME.get(chave);
  if (b) return { macro: b.macro, sub: b.sub, tags: tagsNome, fonte: "benchmark", benchmark: b };

  // Variante de um cenário do benchmark ("VT Pasu Valorant S5"): pega a categoria, sem a régua
  const n = nucleoVT(chave);
  const bn = n ? POR_NUCLEO.get(n) : undefined;
  if (bn) return { macro: bn.macro, sub: bn.sub, tags: tagsNome, fonte: "benchmark" };

  // O nome vem antes dos tiros: target switching com arma automática (waldoTS com LG, por
  // exemplo) tem muitos tiros por kill e seria lido como tracking.
  const doNome = porNome(chave);
  if (doNome) return { macro: doNome.macro, sub: doNome.sub ?? null, tags: tagsNome, fonte: "nome" };
  const doSinal = macroPorSinais(sinais);
  if (doSinal) return { macro: doSinal, sub: null, tags: tagsNome, fonte: "sinais" };

  return { macro: null, sub: null, tags: tagsNome, fonte: "nenhuma" };
}

export const NOME_FONTE: Record<Fonte, string> = {
  manual: "sua escolha",
  benchmark: "benchmark Voltaic",
  sinais: "tiros por kill",
  nome: "pelo nome",
  nenhuma: "sem classificação",
};
