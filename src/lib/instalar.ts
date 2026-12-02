/**
 * Instalação do site como app (PWA).
 * O Chrome/Edge/Android avisa com o evento "beforeinstallprompt", que precisa ser guardado logo na
 * abertura do site para o botão "Instalar" usar depois. O iPhone não tem esse evento: lá a pessoa
 * instala pelo Compartilhar > Adicionar à Tela de Início, e o site só mostra o passo a passo.
 */

interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let pendente: EventoInstalar | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export function iniciarInstalacao() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pendente = e as EventoInstalar;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    pendente = null;
    avisar();
  });
}

export function aoMudarInstalacao(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

/** Já está aberto como app instalado (tela inicial / janela própria)? */
export function estaInstalado() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function ehIPhone() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

export function podeInstalarDireto() {
  return pendente !== null;
}

export async function instalar(): Promise<boolean> {
  if (!pendente) return false;
  const e = pendente;
  pendente = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  avisar();
  return outcome === "accepted";
}
