import { useState } from "react";
import { BellRing, ChevronDown, ChevronRight, Plus, Save, Send, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  INFO_TIPO,
  configNotificacoes,
  horariosDoDia,
  novoLembreteLivre,
  pedirPermissao,
  permissaoNotificacoes,
  proximoAviso,
  salvarConfigNotificacoes,
  suportaNotificacoes,
  testarNotificacao,
  type ConfigNotificacoes,
  type Lembrete,
} from "@/data/notificacoes";
import { getDados } from "@/data/store";

const DIAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const NOMES_DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const botao = "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50";
const campo = "bg-card border border-border rounded-lg px-2.5 py-1.5 text-sm";

function resumoDias(dias: number[]) {
  const d = [...dias].sort().join(",");
  if (d === "0,1,2,3,4,5,6") return "todos os dias";
  if (d === "1,2,3,4,5") return "seg a sex";
  if (d === "0,6") return "fim de semana";
  if (!dias.length) return "nenhum dia";
  return dias.map((i) => NOMES_DIAS[i].slice(0, 3)).join(", ");
}

function resumoHorarios(l: Lembrete) {
  if (l.tipo === "agua" && l.intervaloMin) {
    const t = l.intervaloMin < 60 ? `${l.intervaloMin} min` : `${l.intervaloMin / 60}h`.replace(".5h", "h30");
    return `a cada ${t}, das ${l.inicio} às ${l.fim}`;
  }
  const hs = horariosDoDia(l);
  return hs.length ? `às ${hs.join(", ")}` : "sem horário";
}

function quando(d: Date | null) {
  if (!d) return "sem horário";
  const hoje = new Date();
  const amanha = new Date();
  amanha.setDate(hoje.getDate() + 1);
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === hoje.toDateString()) return `hoje às ${hora}`;
  if (d.toDateString() === amanha.toDateString()) return `amanhã às ${hora}`;
  return `${NOMES_DIAS[d.getDay()]} às ${hora}`;
}

/** Cartão das Configurações: o que lembrar, em que horários e em quais dias. Fica só neste aparelho. */
export default function Notificacoes({ avisar }: { avisar: (tipo: "ok" | "erro", texto: string) => void }) {
  const [cfg, setCfg] = useState<ConfigNotificacoes>(configNotificacoes);
  const [permissao, setPermissao] = useState(permissaoNotificacoes);
  const [alterado, setAlterado] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const fisicoAtivo = getDados().metas.treino_fisico_ativo !== false;

  const mudar = (c: ConfigNotificacoes) => {
    setCfg(c);
    setAlterado(true);
  };
  const mudarLembrete = (id: string, parcial: Partial<Lembrete>) =>
    mudar({ ...cfg, lembretes: cfg.lembretes.map((l) => (l.id === id ? { ...l, ...parcial } : l)) });

  const salvar = (c = cfg) => {
    try {
      salvarConfigNotificacoes(c);
      setAlterado(false);
      avisar("ok", c.ligado ? "Notificações salvas." : "Configuração salva. As notificações estão desligadas.");
    } catch (e) {
      avisar("erro", e instanceof Error ? e.message : String(e));
    }
  };

  const ligar = async (ligado: boolean) => {
    if (ligado) {
      const p = await pedirPermissao();
      setPermissao(p);
      if (p !== "granted") {
        avisar("erro", "O navegador bloqueou as notificações. Libere nas permissões do site (ícone ao lado do endereço) e tente de novo.");
        return;
      }
    }
    const c = { ...cfg, ligado };
    setCfg(c);
    salvar(c);
  };

  const testar = async (l?: Lembrete) => {
    try {
      await testarNotificacao(l);
      setPermissao(permissaoNotificacoes());
    } catch (e) {
      avisar("erro", e instanceof Error ? e.message : String(e));
    }
  };

  if (!suportaNotificacoes()) {
    return (
      <p className="text-xs text-muted-foreground">
        Este navegador não tem notificações. No iPhone, instale o ValkAim na Tela de Início (iOS 16.4 ou mais novo) e abra por lá.
      </p>
    );
  }

  const lembretes = cfg.lembretes.filter((l) => l.tipo !== "fisico" || fisicoAtivo);

  return (
    <div className="space-y-4">
      <label className="flex items-start gap-2.5 bg-secondary/30 p-3 rounded-xl border border-border text-xs cursor-pointer">
        <input type="checkbox" className="mt-0.5" checked={cfg.ligado && permissao === "granted"} onChange={(e) => void ligar(e.target.checked)} />
        <span>
          <span className="font-semibold">Receber lembretes neste aparelho</span>
          <span className="block text-muted-foreground mt-0.5">
            Os avisos saem enquanto o ValkAim estiver aberto, numa aba ou instalado como app (pode ficar minimizado). Com ele
            totalmente fechado, o navegador não deixa o site rodar.
            {permissao === "denied" && <strong className="block text-red-400 mt-1">O navegador está bloqueando as notificações deste site.</strong>}
          </span>
        </span>
      </label>

      <div className={cn("space-y-2", !cfg.ligado && "opacity-60")}>
        {lembretes.map((l) => {
          const info = INFO_TIPO[l.tipo];
          const usaIntervalo = l.tipo === "agua" && !!l.intervaloMin;
          return (
            <div key={l.id} className={cn("rounded-xl border p-3 space-y-3", l.ativo ? "border-primary/40 bg-primary/5" : "border-border bg-secondary/20")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input type="checkbox" checked={l.ativo} onChange={(e) => mudarLembrete(l.id, { ativo: e.target.checked })} />
                  {l.tipo === "livre" ? l.titulo || "Lembrete livre" : info.nome}
                </label>
                <button
                  onClick={() => setAberto(aberto === l.id ? null : l.id)}
                  className="flex-1 min-w-[160px] text-left text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                  title="Mudar horários, dias e mensagem"
                >
                  {aberto === l.id ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  {l.ativo ? `${resumoHorarios(l)} · ${resumoDias(l.dias)}${info.temCondicao && l.soSePendente ? " · só se faltar" : ""}` : info.descricao}
                </button>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  {l.ativo && <span>Próximo: {quando(proximoAviso(l))}</span>}
                  <button onClick={() => void testar(l)} className="p-1.5 rounded-lg hover:bg-secondary hover:text-foreground" title="Testar este lembrete">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                  {l.tipo === "livre" && (
                    <button
                      onClick={() => mudar({ ...cfg, lembretes: cfg.lembretes.filter((x) => x.id !== l.id) })}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 hover:text-red-400"
                      title="Apagar lembrete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {aberto === l.id && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="space-y-1 font-semibold">
                      <span>Título da notificação</span>
                      <input className={cn(campo, "w-full")} value={l.titulo} onChange={(e) => mudarLembrete(l.id, { titulo: e.target.value })} />
                    </label>
                    <label className="space-y-1 font-semibold">
                      <span>{l.tipo === "livre" ? "Mensagem" : "Mensagem extra (opcional)"}</span>
                      <input
                        className={cn(campo, "w-full")}
                        placeholder={l.tipo === "livre" ? "Ex.: tomar creatina" : "Ex.: foco no crosshair placement"}
                        value={l.texto}
                        onChange={(e) => mudarLembrete(l.id, { texto: e.target.value })}
                      />
                    </label>
                  </div>

                  {l.tipo === "agua" && (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5">
                        <input type="radio" checked={usaIntervalo} onChange={() => mudarLembrete(l.id, { intervaloMin: 90, inicio: l.inicio ?? "09:00", fim: l.fim ?? "21:00" })} />
                        Repetir ao longo do dia
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input type="radio" checked={!usaIntervalo} onChange={() => mudarLembrete(l.id, { intervaloMin: 0, horarios: l.horarios.length ? l.horarios : ["10:00", "15:00"] })} />
                        Horários fixos
                      </label>
                    </div>
                  )}

                  {usaIntervalo ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span>A cada</span>
                      <select className={campo} value={l.intervaloMin} onChange={(e) => mudarLembrete(l.id, { intervaloMin: Number(e.target.value) })}>
                        {[30, 45, 60, 90, 120, 180].map((m) => (
                          <option key={m} value={m}>
                            {m < 60 ? `${m} min` : `${m / 60}h`.replace(".5h", "h30")}
                          </option>
                        ))}
                      </select>
                      <span>das</span>
                      <input type="time" className={campo} value={l.inicio} onChange={(e) => mudarLembrete(l.id, { inicio: e.target.value })} />
                      <span>às</span>
                      <input type="time" className={campo} value={l.fim} onChange={(e) => mudarLembrete(l.id, { fim: e.target.value })} />
                      <span className="text-muted-foreground">({horariosDoDia(l).length} avisos por dia)</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">Horários:</span>
                      {l.horarios.map((h, i) => (
                        <span key={i} className="flex items-center gap-1">
                          <input
                            type="time"
                            className={campo}
                            value={h}
                            onChange={(e) => mudarLembrete(l.id, { horarios: l.horarios.map((x, j) => (j === i ? e.target.value : x)) })}
                          />
                          {l.horarios.length > 1 && (
                            <button
                              onClick={() => mudarLembrete(l.id, { horarios: l.horarios.filter((_, j) => j !== i) })}
                              className="p-1 rounded hover:text-red-400"
                              title="Tirar este horário"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      ))}
                      <button
                        onClick={() => mudarLembrete(l.id, { horarios: [...l.horarios, l.horarios[l.horarios.length - 1] ?? "12:00"] })}
                        className="px-2 py-1 rounded-lg border border-dashed border-border hover:text-foreground text-muted-foreground flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> horário
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">Dias:</span>
                    {DIAS.map((d, i) => {
                      const on = l.dias.includes(i);
                      return (
                        <button
                          key={i}
                          title={NOMES_DIAS[i]}
                          onClick={() => mudarLembrete(l.id, { dias: on ? l.dias.filter((x) => x !== i) : [...l.dias, i].sort() })}
                          className={cn(
                            "w-7 h-7 rounded-lg border text-[11px] font-bold transition-colors",
                            on ? "bg-primary text-primary-foreground border-primary" : "bg-secondary/40 border-border text-muted-foreground",
                          )}
                        >
                          {d}
                        </button>
                      );
                    })}
                    <button onClick={() => mudarLembrete(l.id, { dias: [1, 2, 3, 4, 5] })} className="text-[11px] text-muted-foreground hover:text-foreground ml-1">
                      seg–sex
                    </button>
                    <button onClick={() => mudarLembrete(l.id, { dias: [0, 1, 2, 3, 4, 5, 6] })} className="text-[11px] text-muted-foreground hover:text-foreground">
                      todos
                    </button>
                  </div>

                  {info.temCondicao && (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={l.soSePendente} onChange={(e) => mudarLembrete(l.id, { soSePendente: e.target.checked })} />
                      Só avisar se a meta de hoje ainda não foi cumprida
                    </label>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => salvar()} disabled={!alterado} className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}>
          <Save className="w-3.5 h-3.5" /> Salvar notificações
        </button>
        <button onClick={() => {
            const novo = novoLembreteLivre();
            mudar({ ...cfg, lembretes: [...cfg.lembretes, novo] });
            setAberto(novo.id);
          }} className={`${botao} bg-secondary border border-border`}>
          <Plus className="w-3.5 h-3.5" /> Novo lembrete livre
        </button>
        <button onClick={() => void testar()} className={`${botao} bg-secondary border border-border`}>
          <BellRing className="w-3.5 h-3.5" /> Testar notificação
        </button>
        {alterado && <span className="text-xs text-amber-400">Alterações ainda não salvas</span>}
      </div>
    </div>
  );
}
