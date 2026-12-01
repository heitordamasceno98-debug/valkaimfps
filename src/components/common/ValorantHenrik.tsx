import { useState } from "react";
import { Eye, EyeOff, Loader2, RefreshCw, Save, Trash2 } from "lucide-react";
import {
  REGIOES,
  configHenrik,
  salvarConfigHenrik,
  sincronizarHenrik,
  testarConta,
  type ConfigHenrik,
  type Regiao,
  type ResultadoHenrik,
} from "@/data/henrikdev";

const botao = "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50";
const campo = "w-full rounded-lg bg-secondary border border-border px-2.5 py-1.5 text-sm";

function dataHora(iso?: string | null) {
  if (!iso) return "nunca";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** Cartão das Configurações: Riot ID + chave da HenrikDev, guardados só neste navegador. */
export default function ValorantHenrik({ avisar }: { avisar: (tipo: "ok" | "erro", texto: string) => void }) {
  const salvo = configHenrik();
  const [riotId, setRiotId] = useState(salvo ? `${salvo.nome}#${salvo.tag}` : "");
  const [regiao, setRegiao] = useState<Regiao>(salvo?.regiao ?? "br");
  const [chave, setChave] = useState(salvo?.chave ?? "");
  const [automatico, setAutomatico] = useState(salvo?.automatico ?? true);
  const [verChave, setVerChave] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [resultado, setResultado] = useState<ResultadoHenrik | null>(null);
  const [, tick] = useState(0);
  const atual = configHenrik();

  const erro = (e: unknown) => avisar("erro", e instanceof Error ? e.message : String(e));

  const salvar = async () => {
    const [nome, tag] = riotId.split("#").map((s) => s?.trim() ?? "");
    if (!nome || !tag) return avisar("erro", "Escreva o Riot ID com a tag, por exemplo Nome#BR1.");
    if (!chave.trim()) return avisar("erro", "Cole a sua chave da HenrikDev.");
    setOcupado(true);
    try {
      const conta = await testarConta({ nome, tag, chave });
      const c: ConfigHenrik = {
        nome,
        tag,
        chave: chave.trim(),
        regiao: conta.regiao && (REGIOES as readonly string[]).includes(conta.regiao) ? conta.regiao : regiao,
        automatico,
        puuid: conta.puuid,
        ultima: null,
      };
      setRegiao(c.regiao);
      salvarConfigHenrik(c);
      setResultado(await sincronizarHenrik(c));
      avisar("ok", "Conta conferida e partidas sincronizadas.");
    } catch (e) {
      erro(e);
    } finally {
      setOcupado(false);
      tick((n) => n + 1);
    }
  };

  const sincronizar = async () => {
    setOcupado(true);
    try {
      setResultado(await sincronizarHenrik());
    } catch (e) {
      erro(e);
    } finally {
      setOcupado(false);
      tick((n) => n + 1);
    }
  };

  const esquecer = () => {
    salvarConfigHenrik(null);
    setChave("");
    setResultado(null);
    tick((n) => n + 1);
    avisar("ok", "Chave e Riot ID apagados deste navegador. As partidas já salvas continuam.");
  };

  return (
    <div className="space-y-3">
      <details className="text-xs text-muted-foreground rounded-xl border border-border bg-secondary/20 p-3">
        <summary className="cursor-pointer font-semibold text-foreground">Como conseguir a sua chave (grátis)</summary>
        <ol className="list-decimal pl-5 mt-2 space-y-1">
          <li>
            Entre no Discord da HenrikDev (o convite está no{" "}
            <a className="underline" href="https://github.com/Henrik-3/unofficial-valorant-api" target="_blank" rel="noreferrer">
              GitHub do projeto
            </a>
            ).
          </li>
          <li>
            Abra o{" "}
            <a className="underline" href="https://api.henrikdev.xyz/dashboard/" target="_blank" rel="noreferrer">
              painel da HenrikDev
            </a>
            , entre com o Discord e gere uma chave <strong>Basic</strong>. Ela sai na hora.
          </li>
          <li>Copie a chave (começa com <code>HDEV-</code>) e cole aqui embaixo com o seu Riot ID.</li>
        </ol>
        <p className="mt-2">
          A chave é sua e pessoal: não compartilhe. Ela fica só neste navegador, não entra no backup e só é enviada para a
          própria HenrikDev. O site busca apenas as partidas do Riot ID que você colocar.
        </p>
      </details>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
        <label className="space-y-1 text-xs font-semibold">
          Riot ID
          <input className={campo} placeholder="Nome#TAG" value={riotId} onChange={(e) => setRiotId(e.target.value)} />
        </label>
        <label className="space-y-1 text-xs font-semibold">
          Região
          <select className={campo} value={regiao} onChange={(e) => setRegiao(e.target.value as Regiao)}>
            {REGIOES.map((r) => (
              <option key={r} value={r}>
                {r.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1 text-xs font-semibold">
        Chave da HenrikDev
        <div className="flex gap-2">
          <input
            className={campo}
            type={verChave ? "text" : "password"}
            autoComplete="off"
            spellCheck={false}
            placeholder="HDEV-..."
            value={chave}
            onChange={(e) => setChave(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setVerChave((v) => !v)}
            className={`${botao} bg-secondary border border-border`}
            aria-label={verChave ? "Esconder a chave" : "Mostrar a chave"}
          >
            {verChave ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" checked={automatico} onChange={(e) => setAutomatico(e.target.checked)} />
        Sincronizar sozinho ao abrir o site (no máximo a cada 15 minutos)
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={salvar} disabled={ocupado} className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}>
          {ocupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Salvar e conferir
        </button>
        {atual && (
          <>
            <button onClick={sincronizar} disabled={ocupado} className={`${botao} bg-secondary border border-border`}>
              <RefreshCw className="w-3.5 h-3.5" /> Sincronizar agora
            </button>
            <button onClick={esquecer} disabled={ocupado} className={`${botao} text-rose-400 hover:bg-rose-500/10`}>
              <Trash2 className="w-3.5 h-3.5" /> Apagar chave
            </button>
            <span className="text-xs text-muted-foreground">Última: {dataHora(atual.ultima)}</span>
          </>
        )}
      </div>

      {resultado && (
        <div className="text-xs rounded-xl border border-border bg-secondary/20 p-3">
          {resultado.novas} partida(s) nova(s)
          {resultado.completadas ? `, ${resultado.completadas} lançada(s) à mão completada(s) com os dados` : ""},{" "}
          {resultado.repetidas} já salva(s). Só entram Deathmatch e Competitivo das últimas partidas.
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        Dados de partidas fornecidos pela{" "}
        <a className="underline" href="https://github.com/Henrik-3/unofficial-valorant-api" target="_blank" rel="noreferrer">
          HenrikDev API
        </a>
        . O ValkAim não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém envolvido na
        produção ou gestão de Valorant.
      </p>
    </div>
  );
}
