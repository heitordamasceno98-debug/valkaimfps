/**
 * Sincronização automática: ao abrir o site (e ao voltar para a aba), lê de novo as pastas do
 * KovaaK's, do Aim Lab e do Aimbeast que a pessoa já escolheu, desde que o navegador já tenha liberado a
 * leitura sem perguntar (no Chrome/Edge, opção "Permitir em todas as visitas"). Se o navegador
 * pedir permissão, não faz nada: a pessoa clica em "Sincronizar agora" nas configurações.
 */

import { pastaLembrada, permissaoJaDada, sincronizarPasta } from "./kovaaks";
import { pastaAimlabLembrada, sincronizarPastaAimlab } from "./aimlab";
import { pastaAimbeastLembrada, sincronizarPastaAimbeast } from "./aimbeast";

export interface UltimaAutoSync {
  quando: string;
  kovaaks: number | null;
  aimlab: number | null;
  aimbeast?: number | null;
}

const CHAVE = "valkaim-ultima-autosync";
const INTERVALO_MIN_MS = 2 * 60 * 1000;
let rodando = false;
let ultimaTentativa = 0;

export function ultimaAutoSync(): UltimaAutoSync | null {
  try {
    const s = localStorage.getItem(CHAVE);
    return s ? (JSON.parse(s) as UltimaAutoSync) : null;
  } catch {
    return null;
  }
}

export async function sincronizarSozinho(): Promise<UltimaAutoSync | null> {
  if (rodando || Date.now() - ultimaTentativa < INTERVALO_MIN_MS) return null;
  rodando = true;
  ultimaTentativa = Date.now();
  try {
    const r: UltimaAutoSync = { quando: new Date().toISOString(), kovaaks: null, aimlab: null, aimbeast: null };
    const pk = await pastaLembrada();
    if (pk && (await permissaoJaDada(pk))) {
      try {
        r.kovaaks = (await sincronizarPasta(pk)).novos;
      } catch (e) {
        console.warn("Sincronização automática do KovaaK's falhou:", e);
      }
    }
    const pa = await pastaAimlabLembrada();
    if (pa && (await permissaoJaDada(pa))) {
      try {
        r.aimlab = (await sincronizarPastaAimlab(pa)).novos;
      } catch (e) {
        console.warn("Sincronização automática do Aim Lab falhou:", e);
      }
    }
    const pb = await pastaAimbeastLembrada();
    if (pb && (await permissaoJaDada(pb))) {
      try {
        r.aimbeast = (await sincronizarPastaAimbeast(pb)).novos;
      } catch (e) {
        console.warn("Sincronização automática do Aimbeast falhou:", e);
      }
    }
    if (r.kovaaks === null && r.aimlab === null && r.aimbeast === null) return null;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(r));
    } catch {
      /* sem localStorage: só não guarda o horário */
    }
    return r;
  } finally {
    rodando = false;
  }
}

export function ligarSincronizacaoAutomatica() {
  if (typeof window === "undefined") return;
  void sincronizarSozinho();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void sincronizarSozinho();
  });
}
