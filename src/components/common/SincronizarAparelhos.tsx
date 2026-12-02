import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, Link2, Loader2, Power, RefreshCw, Trash2 } from "lucide-react";
import {
  aoMudarNuvem,
  apagarNuvem,
  configNuvem,
  desligarNuvem,
  estadoNuvem,
  ligarNuvem,
  sincronizarNuvem,
} from "@/data/nuvem";

const botao = "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50";
const campo = "w-full rounded-lg bg-secondary border border-border px-2.5 py-1.5 text-sm font-mono uppercase";

function dataHora(iso?: string | null) {
  if (!iso) return "ainda não";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** Cartão das Configurações: sincronizar os dados entre PC e celular por uma frase secreta. */
export default function SincronizarAparelhos({ avisar }: { avisar: (tipo: "ok" | "erro", texto: string) => void }) {
  const [, tick] = useState(0);
  useEffect(() => aoMudarNuvem(() => tick((n) => n + 1)), []);
  const [frase, setFrase] = useState("");
  const [verFrase, setVerFrase] = useState(false);
  const [copiada, setCopiada] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);

  const cfg = configNuvem();
  const estado = estadoNuvem();

  const rodar = async (f: () => Promise<unknown>, ok?: string) => {
    setOcupado(true);
    try {
      await f();
      if (ok) avisar("ok", ok);
    } catch (e) {
      avisar("erro", e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
      tick((n) => n + 1);
    }
  };

  const copiar = async () => {
    if (!cfg) return;
    try {
      await navigator.clipboard.writeText(cfg.frase);
      setCopiada(true);
      setTimeout(() => setCopiada(false), 2000);
    } catch {
      setVerFrase(true);
    }
  };

  const explicacao = (
    <p className="text-xs text-muted-foreground">
      Os dados vão criptografados aqui no navegador com uma frase secreta. Na nuvem fica só um bloco ilegível: sem a
      frase, ninguém consegue ler, nem quem mantém o site. A chave da HenrikDev, as pastas e o tema continuam separados
      em cada aparelho.
    </p>
  );

  if (!cfg) {
    return (
      <div className="space-y-4">
        {explicacao}
        <div className="rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
          <p className="text-xs font-semibold text-foreground">Primeiro aparelho (normalmente o PC)</p>
          <button
            onClick={() => rodar(() => ligarNuvem(), "Sincronização ligada. Use a frase para conectar o celular.")}
            disabled={ocupado}
            className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
          >
            {ocupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />}
            Ligar e criar frase
          </button>
        </div>
        <div className="rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
          <p className="text-xs font-semibold text-foreground">Já liguei em outro aparelho</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              className={campo}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={frase}
              onChange={(e) => setFrase(e.target.value)}
            />
            <button
              onClick={() => rodar(() => ligarNuvem(frase), "Aparelho conectado. Os dados foram juntados.")}
              disabled={ocupado || !frase.trim()}
              className={`${botao} bg-secondary border border-border shrink-0 justify-center`}
            >
              {ocupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
              Conectar
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            O que já existe neste aparelho é juntado com a cópia da nuvem, sem duplicar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {explicacao}
      <div className="rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
        <p className="text-xs font-semibold text-foreground">Sua frase (use a mesma nos outros aparelhos)</p>
        <div className="flex gap-2">
          <code className="flex-1 rounded-lg bg-secondary border border-border px-2.5 py-1.5 text-sm tracking-wider">
            {verFrase ? cfg.frase : cfg.frase.replace(/[A-Z0-9]/g, "•")}
          </code>
          <button
            onClick={() => setVerFrase((v) => !v)}
            className={`${botao} bg-secondary border border-border`}
            aria-label={verFrase ? "Esconder a frase" : "Mostrar a frase"}
          >
            {verFrase ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <button onClick={copiar} className={`${botao} bg-secondary border border-border`} aria-label="Copiar a frase">
            {copiada ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Guarde a frase num lugar seguro. Quem tiver a frase vê e altera os seus dados. Se perder, não tem como
          recuperar a cópia da nuvem, mas os dados de cada aparelho continuam lá.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => rodar(() => sincronizarNuvem(), "Sincronizado.")}
          disabled={ocupado || estado.fase === "sincronizando"}
          className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          {estado.fase === "sincronizando" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Sincronizar agora
        </button>
        <button
          onClick={() => rodar(() => desligarNuvem(), "Desligado neste aparelho. Os dados daqui continuam.")}
          disabled={ocupado}
          className={`${botao} bg-secondary border border-border`}
        >
          <Power className="w-3.5 h-3.5" /> Desligar neste aparelho
        </button>
        {confirmarApagar ? (
          <button
            onClick={() => rodar(() => apagarNuvem(), "Cópia da nuvem apagada. Os dados deste aparelho continuam.")}
            disabled={ocupado}
            className={`${botao} bg-red-600 text-white hover:bg-red-700`}
          >
            <Trash2 className="w-3.5 h-3.5" /> Confirmar: apagar da nuvem
          </button>
        ) : (
          <button onClick={() => setConfirmarApagar(true)} disabled={ocupado} className={`${botao} text-red-400 hover:bg-red-500/10`}>
            <Trash2 className="w-3.5 h-3.5" /> Apagar cópia da nuvem
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {estado.fase === "sincronizando"
          ? "Sincronizando…"
          : `Última sincronização: ${dataHora(cfg.ultima)}. Sincroniza sozinho ao abrir o site e alguns segundos depois de cada mudança.`}
      </p>
      {estado.fase === "erro" && <p className="text-xs text-red-400">{estado.mensagem}</p>}
    </div>
  );
}
