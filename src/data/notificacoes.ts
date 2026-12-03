/**
 * Lembretes do ValkAim, configurados por aparelho (localStorage, fora do backup e da nuvem).
 *
 * Cada lembrete tem horário (ou intervalo, no caso da água), dias da semana e a opção de só avisar
 * se a meta do dia ainda não foi batida. Os avisos saem enquanto o ValkAim estiver aberto, numa aba
 * ou instalado como app (mesmo minimizado). Com o app totalmente fechado o navegador não roda nada:
 * isso exige Web Push com um servidor, que é uma etapa separada.
 */

import { getDailySummary, type DailySummary } from "@/api/client";
import { getDados, hojeISO } from "./store";

const CHAVE = "valkaim-notificacoes";
const CHAVE_DISPARADOS = "valkaim-notificacoes-disparadas";
/** Lembrete atrasado (site fechado na hora) ainda sai se o atraso for menor que isso. */
const TOLERANCIA_MIN = 45;

export type TipoLembrete = "agua" | "sono" | "alongamento" | "mira" | "partidas" | "fisico" | "vod" | "resumo" | "livre";

export interface Lembrete {
  id: string;
  tipo: TipoLembrete;
  ativo: boolean;
  /** Título que aparece na notificação (editável). */
  titulo: string;
  /** Texto do lembrete livre; nos outros, complemento opcional. */
  texto: string;
  /** Horários fixos "HH:MM". Na água, usado só quando não há intervalo. */
  horarios: string[];
  /** Dias da semana (0 = domingo ... 6 = sábado). */
  dias: number[];
  /** Só avisa se a meta ligada a este lembrete ainda não foi cumprida hoje. */
  soSePendente: boolean;
  /** Água: repetir a cada N minutos entre inicio e fim. 0 = usar horários fixos. */
  intervaloMin?: number;
  inicio?: string;
  fim?: string;
}

export interface ConfigNotificacoes {
  ligado: boolean;
  lembretes: Lembrete[];
}

export const TODOS_OS_DIAS = [0, 1, 2, 3, 4, 5, 6];
const SEG_A_SEX = [1, 2, 3, 4, 5];

export const INFO_TIPO: Record<TipoLembrete, { nome: string; descricao: string; temCondicao: boolean }> = {
  agua: { nome: "Água", descricao: "Lembra de beber água ao longo do dia", temCondicao: true },
  sono: { nome: "Registrar o sono", descricao: "Pede para anotar quanto você dormiu", temCondicao: true },
  alongamento: { nome: "Alongamento", descricao: "Rotina de alongamento e fisioterapia", temCondicao: true },
  mira: { nome: "Treino de mira", descricao: "KovaaK's, Aim Lab ou Aimbeast", temCondicao: true },
  partidas: { nome: "Partidas", descricao: "DMs e ranqueadas do dia", temCondicao: true },
  fisico: { nome: "Treino físico", descricao: "Cardio e musculação", temCondicao: true },
  vod: { nome: "VOD / estudo", descricao: "Revisão de partida ou leitura", temCondicao: true },
  resumo: { nome: "Resumo do dia", descricao: "Mostra a disciplina do dia e o que faltou", temCondicao: false },
  livre: { nome: "Lembrete livre", descricao: "Texto e horário que você quiser", temCondicao: false },
};

function base(tipo: TipoLembrete, horarios: string[], dias = TODOS_OS_DIAS, extra: Partial<Lembrete> = {}): Lembrete {
  return {
    id: tipo,
    tipo,
    ativo: false,
    titulo: INFO_TIPO[tipo].nome,
    texto: "",
    horarios,
    dias,
    soSePendente: INFO_TIPO[tipo].temCondicao,
    ...extra,
  };
}

export function configPadrao(): ConfigNotificacoes {
  return {
    ligado: false,
    lembretes: [
      base("agua", [], TODOS_OS_DIAS, { ativo: true, intervaloMin: 90, inicio: "09:00", fim: "21:00" }),
      base("sono", ["10:00"]),
      base("alongamento", ["18:00"], TODOS_OS_DIAS, { ativo: true }),
      base("mira", ["19:00"], TODOS_OS_DIAS, { ativo: true }),
      base("partidas", ["20:30"], TODOS_OS_DIAS, { ativo: true }),
      base("fisico", ["17:00"], SEG_A_SEX),
      base("vod", ["21:30"]),
      base("resumo", ["22:30"], TODOS_OS_DIAS, { ativo: true }),
    ],
  };
}

export function configNotificacoes(): ConfigNotificacoes {
  const padrao = configPadrao();
  try {
    const s = localStorage.getItem(CHAVE);
    if (!s) return padrao;
    const salvo = JSON.parse(s) as ConfigNotificacoes;
    // Lembretes fixos que ainda não existiam na config salva entram desligados
    const ids = new Set(salvo.lembretes.map((l) => l.id));
    const novos = padrao.lembretes.filter((l) => !ids.has(l.id)).map((l) => ({ ...l, ativo: false }));
    return { ligado: !!salvo.ligado, lembretes: [...salvo.lembretes, ...novos] };
  } catch {
    return padrao;
  }
}

export function salvarConfigNotificacoes(c: ConfigNotificacoes) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(c));
  } catch {
    throw new Error("Este navegador não deixou guardar a configuração (modo anônimo?).");
  }
}

export function novoLembreteLivre(): Lembrete {
  return {
    id: `livre-${Date.now().toString(36)}`,
    tipo: "livre",
    ativo: true,
    titulo: "Lembrete",
    texto: "",
    horarios: ["12:00"],
    dias: TODOS_OS_DIAS,
    soSePendente: false,
  };
}

export function suportaNotificacoes(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function permissaoNotificacoes(): NotificationPermission | "indisponivel" {
  return suportaNotificacoes() ? Notification.permission : "indisponivel";
}

export async function pedirPermissao(): Promise<NotificationPermission | "indisponivel"> {
  if (!suportaNotificacoes()) return "indisponivel";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

/* ─── Horários ──────────────────────────────────────── */

const paraMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const paraHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Horários do lembrete num dia, em "HH:MM", em ordem. */
export function horariosDoDia(l: Lembrete): string[] {
  if (l.tipo === "agua" && l.intervaloMin && l.intervaloMin > 0 && l.inicio && l.fim) {
    const out: string[] = [];
    const fim = paraMin(l.fim);
    for (let t = paraMin(l.inicio); t <= fim && out.length < 48; t += Math.max(15, l.intervaloMin)) out.push(paraHHMM(t));
    return out;
  }
  return [...new Set(l.horarios.filter((h) => /^\d{2}:\d{2}$/.test(h)))].sort();
}

/** Próximo aviso de cada lembrete ativo, para mostrar na tela. */
export function proximoAviso(l: Lembrete, agora = new Date()): Date | null {
  if (!l.ativo || l.dias.length === 0) return null;
  const hs = horariosDoDia(l);
  if (!hs.length) return null;
  for (let d = 0; d < 8; d++) {
    const dia = new Date(agora);
    dia.setDate(agora.getDate() + d);
    if (!l.dias.includes(dia.getDay())) continue;
    for (const h of hs) {
      const [hh, mm] = h.split(":").map(Number);
      const quando = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), hh, mm);
      if (quando > agora) return quando;
    }
  }
  return null;
}

/* ─── Conteúdo e condição ───────────────────────────── */

/** Devolve o corpo da notificação, ou null quando não precisa avisar (meta já cumprida). */
function mensagem(l: Lembrete, s: DailySummary): string | null {
  const pend = l.soSePendente;
  const extra = l.texto.trim();
  const com = (t: string) => (extra ? `${t} ${extra}` : t);
  switch (l.tipo) {
    case "agua": {
      const alvo = s.water_target_ml;
      if (pend && alvo > 0 && s.water_ml >= alvo) return null;
      return com(alvo > 0 ? `Você está em ${(s.water_ml / 1000).toFixed(1)}L de ${(alvo / 1000).toFixed(1)}L. Bora um copo.` : "Bora um copo d'água.");
    }
    case "sono":
      if (pend && s.sleep_hours !== null && s.sleep_hours !== undefined) return null;
      return com("Quanto você dormiu esta noite? Anote no painel.");
    case "alongamento":
      if (pend && s.stretching_done) return null;
      return com("Hora do alongamento: punhos, antebraço e ombros.");
    case "mira": {
      const alvo = s.target_aim_time;
      if (pend && alvo > 0 && s.total_aim_time >= alvo) return null;
      return com(alvo > 0 ? `${Math.round(s.total_aim_time)} de ${alvo} min de mira hoje.` : "Hora do treino de mira.");
    }
    case "partidas": {
      const alvo = s.target_partidas ?? s.target_dms + s.target_comp_matches;
      const feitas = s.dms_played + s.comp_played;
      if (pend && alvo > 0 && feitas >= alvo) return null;
      return com(alvo > 0 ? `${feitas} de ${alvo} partidas hoje (${s.dms_played} DM, ${s.comp_played} comp).` : "Hora das partidas.");
    }
    case "fisico": {
      if (getDados().metas.treino_fisico_ativo === false) return null;
      const cardioOk = s.cardio_done || (s.target_cardio_minutes > 0 && s.cardio_minutes >= s.target_cardio_minutes);
      const ok = s.is_weekday ? cardioOk && s.workout_done : cardioOk;
      if (pend && ok) return null;
      const falta = [!cardioOk ? "cardio" : null, s.is_weekday && !s.workout_done ? "musculação" : null].filter(Boolean).join(" e ");
      return com(falta ? `Falta ${falta} hoje.` : "Hora do treino físico.");
    }
    case "vod": {
      const alvo = s.target_vod_minutes;
      if (pend && alvo > 0 && s.vod_review_minutes >= alvo) return null;
      return com(alvo > 0 ? `${Math.round(s.vod_review_minutes)} de ${alvo} min de VOD/estudo hoje.` : "Hora de revisar um VOD ou ler um pouco.");
    }
    case "resumo": {
      const alvoPartidas = s.target_partidas ?? s.target_dms + s.target_comp_matches;
      const fisico = getDados().metas.treino_fisico_ativo !== false;
      const cardioOk = s.cardio_done || (s.target_cardio_minutes > 0 && s.cardio_minutes >= s.target_cardio_minutes);
      const faltou = [
        s.water_target_ml > 0 && s.water_ml < s.water_target_ml ? "água" : null,
        s.target_aim_time > 0 && s.total_aim_time < s.target_aim_time ? "mira" : null,
        alvoPartidas > 0 && s.dms_played + s.comp_played < alvoPartidas ? "partidas" : null,
        s.target_vod_minutes > 0 && s.vod_review_minutes < s.target_vod_minutes ? "VOD" : null,
        fisico && !(s.is_weekday ? cardioOk && s.workout_done : cardioOk) ? "físico" : null,
        !s.stretching_done ? "alongamento" : null,
      ].filter(Boolean);
      return com(`Disciplina de hoje: ${s.discipline_score}%. ${faltou.length ? `Faltou: ${faltou.join(", ")}.` : "Tudo cumprido!"}`);
    }
    case "livre":
      return extra || l.titulo;
  }
}

async function mostrar(titulo: string, corpo: string, tag: string) {
  const opcoes: NotificationOptions = { body: corpo, tag, icon: "/pwa-192.png", badge: "/pwa-192.png", data: { url: "/" } };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.showNotification(titulo, opcoes);
      return;
    }
  } catch {
    /* cai para a notificação simples */
  }
  new Notification(titulo, opcoes);
}

export async function testarNotificacao(l?: Lembrete) {
  const p = await pedirPermissao();
  if (p !== "granted") throw new Error("O navegador não liberou as notificações. Libere nas permissões do site e tente de novo.");
  if (!l) return mostrar("ValkAim", "Notificações funcionando. Os lembretes vão chegar assim.", "valkaim-teste");
  const s = await getDailySummary(hojeISO());
  const corpo = mensagem({ ...l, soSePendente: false }, s) ?? l.titulo;
  return mostrar(l.titulo, corpo, `valkaim-teste-${l.id}`);
}

/* ─── Agendador (roda com o site aberto) ─────────────── */

function disparados(): Record<string, true> {
  try {
    const s = localStorage.getItem(CHAVE_DISPARADOS);
    const obj = s ? (JSON.parse(s) as Record<string, true>) : {};
    // Guarda só os de hoje
    const hoje = hojeISO();
    return Object.fromEntries(Object.entries(obj).filter(([k]) => k.includes(`|${hoje}|`)));
  } catch {
    return {};
  }
}

function marcar(chave: string) {
  const d = disparados();
  d[chave] = true;
  try {
    localStorage.setItem(CHAVE_DISPARADOS, JSON.stringify(d));
  } catch {
    /* sem localStorage: pode repetir, mas não quebra */
  }
}

export async function verificarLembretes(agora = new Date()) {
  const c = configNotificacoes();
  if (!c.ligado || permissaoNotificacoes() !== "granted") return;
  const hoje = hojeISO(agora);
  const minAgora = agora.getHours() * 60 + agora.getMinutes();
  const feitos = disparados();
  const pendentes: { l: Lembrete; chave: string }[] = [];
  for (const l of c.lembretes) {
    if (!l.ativo || !l.dias.includes(agora.getDay())) continue;
    // Só o horário mais recente que já passou (sem rajada de avisos atrasados)
    const passados = horariosDoDia(l).filter((h) => paraMin(h) <= minAgora && minAgora - paraMin(h) <= TOLERANCIA_MIN);
    const h = passados[passados.length - 1];
    if (!h) continue;
    const chave = `${l.id}|${hoje}|${h}`;
    if (!feitos[chave]) pendentes.push({ l, chave });
  }
  if (!pendentes.length) return;
  const resumo = await getDailySummary(hoje);
  for (const { l, chave } of pendentes) {
    marcar(chave);
    const corpo = mensagem(l, resumo);
    if (corpo) await mostrar(l.titulo, corpo, `valkaim-${l.id}`);
  }
}

let ligado = false;
export function ligarLembretes() {
  if (ligado || typeof window === "undefined" || !suportaNotificacoes()) return;
  ligado = true;
  const rodar = () => void verificarLembretes().catch((e) => console.warn("Lembretes:", e));
  rodar();
  window.setInterval(rodar, 30 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") rodar();
  });
}
