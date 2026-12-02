import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, SquarePlus } from "lucide-react";
import { aoMudarInstalacao, ehIPhone, estaInstalado, instalar, podeInstalarDireto } from "@/lib/instalar";

/** Cartão das Configurações: instalar o ValkAim como app no celular ou no PC. */
export default function InstalarApp() {
  const [, tick] = useState(0);
  useEffect(() => aoMudarInstalacao(() => tick((n) => n + 1)), []);

  if (estaInstalado()) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CheckCircle2 className="w-4 h-4 text-primary" /> Você já está usando o ValkAim instalado como app.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs text-muted-foreground">
        Instalado, o ValkAim abre em tela cheia, com ícone próprio, e continua abrindo sem internet. No celular dá para
        registrar sono, cardio, metas e partidas e ver os gráficos. A leitura das pastas do KovaaK's, Aim Lab e Aimbeast
        continua só no PC.
      </p>
      {podeInstalarDireto() ? (
        <button
          onClick={() => void instalar()}
          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Instalar app
        </button>
      ) : ehIPhone() ? (
        <ol className="list-decimal pl-5 space-y-1 text-xs text-muted-foreground">
          <li>Abra este site no Safari.</li>
          <li>
            Toque em <Share className="inline w-3.5 h-3.5 -mt-0.5" /> <strong>Compartilhar</strong>.
          </li>
          <li>
            Escolha <SquarePlus className="inline w-3.5 h-3.5 -mt-0.5" /> <strong>Adicionar à Tela de Início</strong> e
            confirme.
          </li>
        </ol>
      ) : (
        <p className="text-xs text-muted-foreground">
          No menu do navegador (⋮), procure <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.
          No Chrome e no Edge o botão também aparece aqui quando o navegador libera.
        </p>
      )}
    </div>
  );
}
