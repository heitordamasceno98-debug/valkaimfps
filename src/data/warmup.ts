/**
 * Compara os cenários do aquecimento (RAMP) com o que foi jogado no KovaaK's ou no Aim Lab.
 *
 * O mesmo mapa tem nomes diferentes em cada trainer ("VT BerryTS Valorant" no KovaaK's,
 * "VT berryTS Valorant" no Aim Lab...), então os nomes são comparados pelo "núcleo": minúsculas,
 * só letras e números, sem as palavras que só marcam versão (VT, Valorant, Easy, Hard...).
 */

const PALAVRAS_TAG = new Set(["vt", "voltaic", "valorant", "val", "easy", "medium", "intermediate", "hard", "advanced", "novice"]);
const MIN_CORTE = 4;

/** Núcleo do aquecimento -> núcleos de mapas equivalentes no outro trainer. */
const ALIASES: Record<string, string[]> = {
  smallflicks: ["smallblinks"],
  varclick: ["blinkclick", "flicksvaried"],
  miniphase: ["minivaried"],
};

export function scenarioCore(nome: string): string {
  return (nome || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((t) => t && !PALAVRAS_TAG.has(t))
    .join("");
}

export function playedCores(nomes: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const n of nomes) {
    const c = scenarioCore(n);
    if (c) out.add(c);
  }
  return out;
}

export function isWarmupDone(nomeAquecimento: string, jogados: Set<string>): boolean {
  const core = scenarioCore(nomeAquecimento);
  if (!core) return false;
  const chaves = [core, ...(ALIASES[core] ?? [])];
  for (const k of chaves) {
    for (const p of jogados) {
      // Jogado contém o núcleo, ou é um nome cortado (4+ letras) que começa o núcleo
      if (p.includes(k) || (p.length >= MIN_CORTE && k.startsWith(p))) return true;
    }
  }
  return false;
}
