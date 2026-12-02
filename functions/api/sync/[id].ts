/**
 * Cloudflare Pages Function: guarda a cópia criptografada da sincronização entre aparelhos.
 *
 * O navegador já manda o backup comprimido e criptografado com a frase da pessoa; aqui só se guarda
 * um bloco de bytes ilegível no KV, sob um id que também sai da frase. Sem a frase, ninguém (nem o
 * dono do site) consegue ler, e ninguém acha o id.
 *
 * Precisa de um namespace KV ligado ao projeto do Pages com o nome de variável SYNC.
 *
 * GET    /api/sync/:id                      → bytes + cabeçalho X-Rev (404 se não existe)
 * PUT    /api/sync/:id  (X-Base-Rev: n)     → grava se a revisão atual ainda for n (senão 409)
 * DELETE /api/sync/:id                      → apaga
 */

interface KV {
  getWithMetadata<M>(chave: string, tipo: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
  put(chave: string, valor: ArrayBuffer, op?: { metadata?: unknown }): Promise<void>;
  delete(chave: string): Promise<void>;
}

interface Env {
  SYNC?: KV;
}

interface Contexto {
  request: Request;
  env: Env;
  params: { id?: string | string[] };
}

interface Meta {
  rev: number;
  em: string;
}

const LIMITE = 10 * 1024 * 1024;

const json = (corpo: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

export async function onRequest({ request, env, params }: Contexto): Promise<Response> {
  const id = String(params.id ?? "");
  if (!/^[0-9a-f]{64}$/.test(id)) return json({ erro: "Endereço de sincronização inválido." }, 400);
  if (!env.SYNC) return json({ erro: "A sincronização ainda não foi configurada neste site." }, 503);
  const chave = `v1:${id}`;

  if (request.method === "GET") {
    const { value, metadata } = await env.SYNC.getWithMetadata<Meta>(chave, "arrayBuffer");
    if (!value) return json({ erro: "Nada salvo com essa frase." }, 404);
    return new Response(value, {
      headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "X-Rev": String(metadata?.rev ?? 0) },
    });
  }

  if (request.method === "PUT") {
    const tamanho = Number(request.headers.get("Content-Length") ?? 0);
    if (tamanho > LIMITE) return json({ erro: "Os dados passaram de 10 MB comprimidos." }, 413);
    const corpo = await request.arrayBuffer();
    if (corpo.byteLength > LIMITE) return json({ erro: "Os dados passaram de 10 MB comprimidos." }, 413);
    if (corpo.byteLength < 29) return json({ erro: "Conteúdo vazio." }, 400);
    const { metadata } = await env.SYNC.getWithMetadata<Meta>(chave, "arrayBuffer");
    const atual = metadata?.rev ?? 0;
    const base = Number(request.headers.get("X-Base-Rev") ?? -1);
    if (base !== atual) return json({ erro: "A cópia mudou em outro aparelho.", rev: atual }, 409, { "X-Rev": String(atual) });
    const meta: Meta = { rev: atual + 1, em: new Date().toISOString() };
    await env.SYNC.put(chave, corpo, { metadata: meta });
    return json({ rev: meta.rev });
  }

  if (request.method === "DELETE") {
    await env.SYNC.delete(chave);
    return json({ ok: true });
  }

  return json({ erro: "Método não permitido." }, 405, { Allow: "GET, PUT, DELETE" });
}
