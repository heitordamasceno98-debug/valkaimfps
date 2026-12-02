/**
 * Sincronização entre aparelhos (PC ↔ celular) por uma frase secreta.
 *
 * - A frase é gerada aqui e fica só nos aparelhos da pessoa (localStorage, fora do backup).
 * - Da frase saem, por PBKDF2, duas coisas: o "endereço" da cópia na nuvem e a chave AES-GCM.
 * - O que vai para a nuvem (/api/sync, Cloudflare KV) é o backup comprimido e criptografado aqui no
 *   navegador. O servidor guarda um bloco ilegível: nem o dono do site consegue ler.
 * - Ao juntar, usa a mescla de três vias (mesclar.ts) com a última versão em comum, guardada no
 *   IndexedDB deste aparelho.
 */

import { aoMudar, getDados, juntarEm, normalizarDados, substituirDados, type ValkData } from "./store";
import { mesclar3 } from "./mesclar";

const CHAVE_CONFIG = "valkaim-nuvem";
const SAL = "valkaim-sync-v1";
const ITERACOES = 210_000;

export interface ConfigNuvem {
  frase: string;
  /** Revisão da nuvem que este aparelho tem (a da última sincronização). */
  rev: number;
  ultima: string | null;
}

export type EstadoNuvem =
  | { fase: "desligada" }
  | { fase: "ociosa"; ultima: string | null }
  | { fase: "sincronizando" }
  | { fase: "erro"; mensagem: string; ultima: string | null };

let estado: EstadoNuvem = { fase: "desligada" };
const ouvintes = new Set<() => void>();

function mudarEstado(e: EstadoNuvem) {
  estado = e;
  ouvintes.forEach((f) => f());
}

export function estadoNuvem() {
  return estado;
}

export function aoMudarNuvem(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

export function configNuvem(): ConfigNuvem | null {
  try {
    const s = localStorage.getItem(CHAVE_CONFIG);
    return s ? (JSON.parse(s) as ConfigNuvem) : null;
  } catch {
    return null;
  }
}

function salvarConfig(c: ConfigNuvem | null) {
  try {
    if (c) localStorage.setItem(CHAVE_CONFIG, JSON.stringify(c));
    else localStorage.removeItem(CHAVE_CONFIG);
  } catch {
    throw new Error("Este navegador não deixou guardar a configuração (modo anônimo?).");
  }
}

/* ─── Frase e criptografia ──────────────────────────── */

// Sem 0/O, 1/I/L, para não confundir ao digitar no celular
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** 20 caracteres em 5 grupos (~99 bits): impossível de adivinhar. */
export function gerarFrase(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const c = [...bytes].map((b) => ALFABETO[b % ALFABETO.length]).join("");
  return c.match(/.{4}/g)!.join("-");
}

/** Aceita a frase com ou sem traços, minúsculas e espaços. */
export function limparFrase(f: string): string | null {
  const c = f.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.length !== 20 || [...c].some((x) => !ALFABETO.includes(x))) return null;
  return c.match(/.{4}/g)!.join("-");
}

interface Chaves {
  id: string;
  chave: CryptoKey;
}

const cacheChaves = new Map<string, Promise<Chaves>>();

function derivar(frase: string): Promise<Chaves> {
  let p = cacheChaves.get(frase);
  if (!p) {
    p = (async () => {
      const enc = new TextEncoder();
      const mat = await crypto.subtle.importKey("raw", enc.encode(frase), "PBKDF2", false, ["deriveBits"]);
      const bits = new Uint8Array(
        await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SAL), iterations: ITERACOES }, mat, 512),
      );
      const id = [...bits.slice(0, 32)].map((b) => b.toString(16).padStart(2, "0")).join("");
      const chave = await crypto.subtle.importKey("raw", bits.slice(32), "AES-GCM", false, ["encrypt", "decrypt"]);
      return { id, chave };
    })();
    cacheChaves.set(frase, p);
  }
  return p;
}

async function comprimir(texto: string): Promise<Uint8Array> {
  const s = new Blob([texto]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

async function descomprimir(b: Uint8Array): Promise<string> {
  const s = new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(s).text();
}

async function cifrar(d: ValkData, chave: CryptoKey): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chave, (await comprimir(JSON.stringify(d))) as BufferSource));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv);
  out.set(ct, 12);
  return out;
}

async function decifrar(b: Uint8Array, chave: CryptoKey): Promise<ValkData> {
  let claro: ArrayBuffer;
  try {
    claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, chave, b.slice(12));
  } catch {
    throw new Error("Não consegui abrir a cópia da nuvem com esta frase.");
  }
  return normalizarDados(JSON.parse(await descomprimir(new Uint8Array(claro))));
}

/* ─── Servidor ──────────────────────────────────────── */

class ErroNuvem extends Error {
  status: number;
  constructor(status: number, msg: string) {
    super(msg);
    this.status = status;
  }
}

async function pedir(id: string, init?: RequestInit): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(`/api/sync/${id}`, { cache: "no-store", ...init });
  } catch {
    throw new ErroNuvem(0, "Sem internet agora. Os dados continuam salvos neste aparelho.");
  }
  if (r.ok || r.status === 404 || r.status === 409) return r;
  let msg = "";
  try {
    msg = ((await r.json()) as { erro?: string }).erro ?? "";
  } catch {
    /* sem corpo */
  }
  if (r.status === 413) throw new ErroNuvem(413, msg || "Os dados ficaram grandes demais para a sincronização.");
  if (r.status === 429) throw new ErroNuvem(429, msg || "Muitas sincronizações seguidas. Tente de novo em um minuto.");
  throw new ErroNuvem(r.status, msg || `A sincronização falhou (${r.status}). Tente mais tarde.`);
}

async function baixarNuvem(id: string, chave: CryptoKey): Promise<{ rev: number; dados: ValkData } | null> {
  const r = await pedir(id);
  if (r.status === 404) return null;
  const rev = Number(r.headers.get("X-Rev")) || 0;
  return { rev, dados: await decifrar(new Uint8Array(await r.arrayBuffer()), chave) };
}

/** Envia; devolve a nova revisão, ou null se a nuvem mudou no meio (conflito). */
async function enviarNuvem(id: string, chave: CryptoKey, d: ValkData, revBase: number): Promise<number | null> {
  const r = await pedir(id, {
    method: "PUT",
    headers: { "Content-Type": "application/octet-stream", "X-Base-Rev": String(revBase) },
    body: (await cifrar(d, chave)) as BodyInit,
  });
  if (r.status === 409) return null;
  return ((await r.json()) as { rev: number }).rev;
}

/* ─── Última versão em comum (IndexedDB) ────────────── */

const DB = "valkaim-nuvem";

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => falha(req.error);
  });
}

async function lerBase(): Promise<ValkData | null> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const req = db.transaction("kv").objectStore("kv").get("base");
    req.onsuccess = () => ok((req.result as ValkData | undefined) ?? null);
    req.onerror = () => falha(req.error);
  });
}

async function gravarBase(d: ValkData | null): Promise<void> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const tx = db.transaction("kv", "readwrite");
    if (d) tx.objectStore("kv").put(d, "base");
    else tx.objectStore("kv").delete("base");
    tx.oncomplete = () => ok();
    tx.onerror = () => falha(tx.error);
  });
}

/* ─── Sincronizar ───────────────────────────────────── */

const copia = (d: ValkData): ValkData => JSON.parse(JSON.stringify(d)) as ValkData;
const mesmo = (a: ValkData, b: ValkData) => JSON.stringify(a) === JSON.stringify(b);

let emAndamento: Promise<void> | null = null;

async function rodar(): Promise<void> {
  const cfg = configNuvem();
  if (!cfg) return;
  const { id, chave } = await derivar(cfg.frase);
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const nuvem = await baixarNuvem(id, chave);
    const local = copia(getDados());
    const base = await lerBase();
    let resultado: ValkData;
    if (!nuvem) resultado = local;
    else if (!base) {
      // Primeira vez deste aparelho: junta o que ele tem na cópia da nuvem, sem duplicar
      resultado = copia(nuvem.dados);
      juntarEm(resultado, local);
    } else if (nuvem.rev === cfg.rev) resultado = local;
    else resultado = mesclar3(base, local, nuvem.dados);

    if (!mesmo(resultado, local)) {
      // Só troca se ninguém mexeu nos dados enquanto a nuvem respondia
      if (!mesmo(local, getDados())) continue;
      await substituirDados(copia(resultado));
    }
    let rev = nuvem?.rev ?? 0;
    if (!nuvem || !mesmo(resultado, nuvem.dados)) {
      const nova = await enviarNuvem(id, chave, resultado, rev);
      if (nova === null) continue; // outro aparelho enviou no meio: baixa de novo e mescla
      rev = nova;
    }
    await gravarBase(resultado);
    salvarConfig({ ...cfg, rev, ultima: new Date().toISOString() });
    return;
  }
  throw new Error("Outro aparelho está sincronizando ao mesmo tempo. Tente de novo em instantes.");
}

/** Sincroniza agora (junta com a nuvem e envia o que mudou). */
export function sincronizarNuvem(): Promise<void> {
  if (!configNuvem()) return Promise.resolve();
  if (emAndamento) return emAndamento;
  mudarEstado({ fase: "sincronizando" });
  emAndamento = rodar()
    .then(() => mudarEstado({ fase: "ociosa", ultima: configNuvem()?.ultima ?? null }))
    .catch((e: unknown) => {
      mudarEstado({ fase: "erro", mensagem: e instanceof Error ? e.message : String(e), ultima: configNuvem()?.ultima ?? null });
      throw e;
    })
    .finally(() => {
      emAndamento = null;
      if (mudouDuranteSync) {
        mudouDuranteSync = false;
        agendar(8000);
      }
    });
  return emAndamento;
}

/** Liga neste aparelho. Sem frase: cria uma nova (primeiro aparelho). Com frase: entra na existente. */
export async function ligarNuvem(frase?: string): Promise<string> {
  const f = frase ? limparFrase(frase) : gerarFrase();
  if (!f) throw new Error("Frase inválida: são 20 letras e números, em 5 grupos de 4.");
  if (frase) {
    // Confere antes de guardar: a frase tem que abrir uma cópia que já existe
    const { id, chave } = await derivar(f);
    const nuvem = await baixarNuvem(id, chave);
    if (!nuvem) throw new Error("Não achei nenhuma cópia com essa frase. Confira se digitou igual ao outro aparelho.");
  }
  await gravarBase(null);
  salvarConfig({ frase: f, rev: 0, ultima: null });
  await sincronizarNuvem();
  return f;
}

/** Desliga só neste aparelho: os dados locais e a cópia da nuvem continuam. */
export async function desligarNuvem() {
  salvarConfig(null);
  await gravarBase(null);
  mudarEstado({ fase: "desligada" });
}

/** Apaga a cópia da nuvem (para todos os aparelhos) e desliga aqui. Os dados locais continuam. */
export async function apagarNuvem() {
  const cfg = configNuvem();
  if (cfg) {
    const { id } = await derivar(cfg.frase);
    await pedir(id, { method: "DELETE" });
  }
  await desligarNuvem();
}

/* ─── Automático ────────────────────────────────────── */

let timer: ReturnType<typeof setTimeout> | null = null;
let ultimaVolta = 0;
let mudouDuranteSync = false;

function agendar(ms: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    sincronizarNuvem().catch(() => {
      /* o erro fica no estado para a tela mostrar */
    });
  }, ms);
}

/** Chamado uma vez ao abrir o site. */
export function ligarNuvemAutomatica() {
  if (configNuvem()) {
    mudarEstado({ fase: "ociosa", ultima: configNuvem()?.ultima ?? null });
    agendar(500);
  }
  // Mudou algo: envia alguns segundos depois (junta várias mudanças numa só)
  aoMudar(() => {
    if (!configNuvem()) return;
    if (emAndamento) mudouDuranteSync = true;
    else agendar(8000);
  });
  // Voltou para o site (trocou de aba ou abriu o app de novo): busca o que o outro aparelho mandou
  document.addEventListener("visibilitychange", () => {
    if (!configNuvem()) return;
    if (document.visibilityState === "visible" && Date.now() - ultimaVolta > 30_000) {
      ultimaVolta = Date.now();
      agendar(300);
    } else if (document.visibilityState === "hidden" && timer) {
      agendar(0);
    }
  });
}
