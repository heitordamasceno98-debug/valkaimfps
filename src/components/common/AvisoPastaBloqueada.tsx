import { AlertTriangle } from "lucide-react";

/** Caminho padrão da pasta stats quando a Steam está instalada no lugar de sempre. */
export const CAMINHO_PADRAO_STATS = String.raw`C:\Program Files (x86)\Steam\steamapps\common\FPSAimTrainer\FPSAimTrainer\stats`;

/**
 * Chrome e Edge recusam (por segurança) qualquer pasta dentro de Program Files no seletor de pastas.
 * Como a pasta stats do KovaaK's fica lá na instalação padrão da Steam, explicamos como tirar o jogo de lá.
 * `destaque` abre o passo a passo e chama a atenção (usado quando o seletor falhou ou foi fechado).
 */
export default function AvisoPastaBloqueada({ destaque = false }: { destaque?: boolean }) {
  return (
    <details
      key={destaque ? "aberto" : "fechado"}
      open={destaque}
      className={`group rounded-xl border p-3 text-xs ${
        destaque ? "border-amber-500/50 bg-amber-500/10" : "border-amber-500/30 bg-amber-500/5"
      }`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        {destaque
          ? "O navegador bloqueou a pasta? Veja como resolver"
          : "O navegador diz que a pasta tem arquivos do sistema e não deixa escolher?"}
        <span className="ml-auto text-muted-foreground group-open:hidden">ver passo a passo</span>
      </summary>

      <div className="mt-3 space-y-2 text-amber-200">
        <p>
          Por segurança, o Chrome e o Edge não deixam nenhum site ler pastas dentro de <strong>Program Files</strong>. Se a
          Steam está no lugar padrão, a pasta stats do KovaaK's fica em{" "}
          <code className="break-all text-amber-300">{CAMINHO_PADRAO_STATS}</code> e cai nesse bloqueio. Não é erro do
          ValkAim nem do jogo.
        </p>
        <p className="font-semibold text-amber-300">Para resolver de vez, tire o KovaaK's de Program Files:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Na Steam, vá em <strong>Configurações → Armazenamento</strong> e adicione uma biblioteca fora de Program Files,
            por exemplo <code>D:\SteamLibrary</code> ou <code>C:\Games</code>.
          </li>
          <li>
            Clique com o botão direito no KovaaK's → <strong>Propriedades → Arquivos instalados → Mover pasta de
            instalação</strong> e escolha essa biblioteca. O jogo é leve, leva poucos segundos.
          </li>
          <li>
            Volte aqui e clique em <strong>Escolher a pasta stats</strong>. Ela passa a ficar em{" "}
            <code className="break-all">(sua biblioteca)\steamapps\common\FPSAimTrainer\FPSAimTrainer\stats</code> e o
            navegador libera.
          </li>
        </ol>
        <p>
          Com a pasta escolhida, a <strong>sincronização automática</strong> funciona: o ValkAim lê os treinos novos sempre
          que você abre o site ou volta para a aba, sem precisar importar os CSVs de novo.
        </p>
        <p className="text-muted-foreground">
          A Steam costuma aceitar só uma biblioteca por disco. Se ela não deixar criar outra no C:, use outro disco (D:,
          E:...). Sem outro disco, dá para continuar com <strong>Selecionar arquivos .csv</strong>: abra a pasta stats,
          aperte Ctrl+A e confirme. As runs que já estavam salvas são ignoradas.
        </p>
      </div>
    </details>
  );
}
