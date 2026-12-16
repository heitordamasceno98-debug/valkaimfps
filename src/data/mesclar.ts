/**
 * Mescla de três vias para a sincronização entre aparelhos.
 *
 * `base` é a última versão que os dois lados tinham em comum (guardada neste aparelho na última
 * sincronização). Comparando cada lado com a base dá para saber quem mudou o quê:
 *  - só um lado mudou um item: vale a mudança desse lado (inclusive apagar);
 *  - os dois mudaram o mesmo item: mescla campo a campo e, onde os dois mexeram no mesmo campo,
 *    vale este aparelho;
 *  - um lado apagou e o outro editou: a edição fica (melhor sobrar do que sumir);
 *  - os dois criaram itens com o mesmo id (ids são locais de cada aparelho): os dois ficam, e o
 *    que veio da nuvem ganha um id novo.
 */

import type { ValkData } from "./store";

type Obj = Record<string, unknown>;

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Mescla campo a campo; onde os dois lados mudaram o mesmo campo, vale `local`. */
function mesclarCampos<T>(base: T | undefined, local: T, remoto: T): T {
  if (!local || !remoto || typeof local !== "object" || typeof remoto !== "object" || Array.isArray(local)) return local;
  const b = (base ?? {}) as Obj;
  const l = local as Obj;
  const r = remoto as Obj;
  const out: Obj = {};
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
    if (!(k in l)) out[k] = k in b ? undefined : r[k];
    else if (!(k in r)) out[k] = l[k];
    else out[k] = igual(l[k], b[k]) ? r[k] : l[k];
    if (out[k] === undefined) delete out[k];
  }
  return out as T;
}

/** Mescla um conjunto de itens identificados por chave. Devolve [chave, item][] na ordem: locais e depois novos da nuvem. */
function mesclarMapa<T>(
  base: Map<string, T>,
  local: Map<string, T>,
  remoto: Map<string, T>,
  aoColidir: (local: T, remoto: T) => T[],
): T[] {
  const out: T[] = [];
  for (const [k, l] of local) {
    const b = base.get(k);
    const r = remoto.get(k);
    if (r === undefined) {
      // Não está na nuvem: ou foi criado aqui, ou a nuvem apagou
      if (b === undefined || !igual(l, b)) out.push(l);
      continue;
    }
    if (igual(l, r)) out.push(l);
    else if (b === undefined) out.push(...aoColidir(l, r));
    else if (igual(l, b)) out.push(r);
    else if (igual(r, b)) out.push(l);
    else out.push(mesclarCampos(b, l, r));
  }
  for (const [k, r] of remoto) {
    if (local.has(k)) continue;
    const b = base.get(k);
    // Não está aqui: ou foi criado na nuvem, ou foi apagado aqui
    if (b === undefined || !igual(r, b)) out.push(r);
  }
  return out;
}

const LISTAS_COM_ID = [
  "kovaaks",
  "aimlab",
  "aimbeast",
  "partidas",
  "erros_partida",
  "reacao",
  "mentalidade",
  "treino_forca",
  "aquecimento",
] as const;

export function mesclar3(base: ValkData, local: ValkData, remoto: ValkData): ValkData {
  const r: ValkData = { ...local };
  let proximo = Math.max(local.proximo_id, remoto.proximo_id, base.proximo_id);

  for (const nome of LISTAS_COM_ID) {
    const porId = (l: { id: number }[]) => new Map(l.map((x) => [String(x.id), x]));
    (r as unknown as Record<string, unknown[]>)[nome] = mesclarMapa(
      porId(base[nome] as { id: number }[]),
      porId(local[nome] as { id: number }[]),
      porId(remoto[nome] as { id: number }[]),
      (l, rem) => [l, { ...rem, id: proximo++ }],
    );
  }

  const porData = (l: ValkData["diario"]) => new Map(l.map((x) => [x.date, x]));
  r.diario = mesclarMapa(porData(base.diario), porData(local.diario), porData(remoto.diario), (l, rem) => [
    mesclarCampos(undefined, l, rem),
  ]);

  const entradas = <T>(o: Record<string, T>) => new Map(Object.entries(o ?? {}));
  const classif = mesclarMapa(
    entradas(Object.fromEntries(Object.entries(base.classificacao).map(([k, v]) => [k, [k, v] as const]))),
    entradas(Object.fromEntries(Object.entries(local.classificacao).map(([k, v]) => [k, [k, v] as const]))),
    entradas(Object.fromEntries(Object.entries(remoto.classificacao).map(([k, v]) => [k, [k, v] as const]))),
    (l) => [l],
  );
  r.classificacao = Object.fromEntries(classif);

  r.metas = mesclarCampos(base.metas, local.metas, remoto.metas);
  r.alongamento = igual(local.alongamento, base.alongamento) ? remoto.alongamento : local.alongamento;

  // A mesma partida puxada da HenrikDev nos dois aparelhos antes de sincronizar: fica uma só
  const vistas = new Set<string>();
  r.partidas = r.partidas.filter((p) => {
    if (!p.match_id) return true;
    if (vistas.has(p.match_id)) return false;
    vistas.add(p.match_id);
    return true;
  });

  r.diario.sort((a, b) => a.date.localeCompare(b.date));
  r.proximo_id = proximo;
  return r;
}
