import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, Plus, Target, Trash2, TrendingUp } from "lucide-react";
import Header from "@/components/layout/Header";
import { aoMudar, hojeISO } from "@/data/store";
import type { FrequenciaErroPartida, RegistroErroPartida, RevisaoPartida, StatusErroPartida } from "@/data/store";
import { atualizarStatusErroPartida, excluirRevisaoPartida, historicoRevisoesPartida, pesoFrequenciaErro, salvarRevisaoPartida, type NovoErroPartida } from "@/data/errosPartida";

const MAPAS=["Abyss","Ascent","Bind","Breeze","Corrode","Haven","Icebox","Lotus","Pearl","Split","Sunset","Outro"];
const CATEGORIAS=["Mira","Movimentação","Posicionamento","Decisão","Habilidades"];
const SUGESTOES=[
 ["Mira","Mira abaixo da altura da cabeça"],["Mira","Ultrapassei a cabeça (overflick)"],
 ["Mira","Disparei antes de alinhar a mira"],["Mira","Demorei para corrigir a mira"],
 ["Movimentação","Disparei enquanto ainda estava me movendo"],["Movimentação","Counter-strafe incompleto ou atrasado"],
 ["Movimentação","Fiz peek muito aberto ou correndo"],["Posicionamento","Fiquei exposto a vários ângulos"],
 ["Posicionamento","Morri para flank sem checar"],["Posicionamento","Repeti o mesmo peek"],
 ["Decisão","Atirei desesperadamente quando fui surpreendido"],["Decisão","Aceitei duelo em desvantagem"],
 ["Decisão","Não joguei para trocar o companheiro (trade)"],["Habilidades","Usei habilidade tarde ou sem valor"],
] as const;
type RascunhoErro=NovoErroPartida;
const vazio=():RascunhoErro=>({categoria:"Mira",titulo:"",contexto:"",frequencia:"1 vez",prioridade:"Média",acao:""});
const dataBR=(iso:string)=>{const [y,m,d]=iso.split("-");return y&&m&&d?d+"/"+m+"/"+y:iso;};
const campo="w-full rounded-lg border border-border bg-secondary/50 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40";
function chaveTitulo(t:string){return t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").trim();}
function agruparErros(revisoes:RevisaoPartida[]){
 const grupos=new Map<string,{categoria:string;titulo:string;partidas:number;ocorrencias:number;abertos:number;emTreino:number;ultimaData:string}>();
 for(const p of revisoes)for(const e of p.erros){
  const k=e.categoria+"|"+chaveTitulo(e.titulo);
  const g=grupos.get(k)??{categoria:e.categoria,titulo:e.titulo,partidas:0,ocorrencias:0,abertos:0,emTreino:0,ultimaData:p.date};
  g.partidas++;g.ocorrencias+=pesoFrequenciaErro(e.frequencia);if(e.status!=="Resolvido")g.abertos++;if(e.status==="Em treino")g.emTreino++;if(p.date>g.ultimaData)g.ultimaData=p.date;grupos.set(k,g);
 }
 return [...grupos.values()].sort((a,b)=>b.partidas-a.partidas||b.ocorrencias-a.ocorrencias).slice(0,5);
}

export default function MatchErrors(){
 const [revisoes,setRevisoes]=useState<RevisaoPartida[]>(()=>historicoRevisoesPartida());
 const [date,setDate]=useState(hojeISO());
 const [map,setMap]=useState("Bind");
 const [agent,setAgent]=useState("Jett");
 const [result,setResult]=useState<RevisaoPartida["result"]>("Derrota");
 const [rr,setRr]=useState("");
 const [erroAtual,setErroAtual]=useState<RascunhoErro>(vazio());
 const [rascunho,setRascunho]=useState<NovoErroPartida[]>([]);
 const [notice,setNotice]=useState("");
 useEffect(()=>aoMudar(()=>setRevisoes(historicoRevisoesPartida())),[]);
 const todos=revisoes.flatMap(p=>p.erros);
 const plano=useMemo(()=>agruparErros(revisoes),[revisoes]);
 const pendentes=todos.filter(e=>e.status!=="Resolvido").length;
 const resolvidos=todos.length-pendentes;
 const adicionarErro=()=>{
  if(!erroAtual.titulo.trim()){setNotice("Descreva o erro ou escolha uma sugestão antes de adicionar.");return;}
  setRascunho(a=>[...a,{...erroAtual,titulo:erroAtual.titulo.trim()}]);setErroAtual(vazio());setNotice("");
 };
 const salvarPartida=()=>{
  if(!rascunho.length){setNotice("Adicione pelo menos um erro observado nesta partida.");return;}
  salvarRevisaoPartida({date,map,agent,result,rr,erros:rascunho});
  setRascunho([]);setErroAtual(vazio());setRr("");setNotice("Revisão salva no histórico. Atualize os status conforme for corrigindo cada erro.");
 };
 const excluir=(p:RevisaoPartida)=>{if(window.confirm("Excluir esta revisão e os erros associados?"))excluirRevisaoPartida(p.id);};
 const estiloStatus=(s:StatusErroPartida)=>s==="Resolvido"?"border-emerald-500/30 bg-emerald-500/10 text-emerald-400":s==="Em treino"?"border-blue-500/30 bg-blue-500/10 text-blue-400":"border-amber-500/30 bg-amber-500/10 text-amber-400";
 return (
  <div className="flex h-full flex-col overflow-y-auto">
   <Header title="Erros das partidas" subtitle="Registre o que precisa corrigir e acompanhe quais falhas continuam se repetindo."/>
   <div className="mx-auto w-full max-w-6xl space-y-5 p-4 pb-24 sm:p-6">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
     <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ClipboardList className="h-4 w-4"/> Partidas revisadas</div><div className="mt-2 text-2xl font-bold">{revisoes.length}</div></div>
     <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><AlertTriangle className="h-4 w-4"/> Erros registrados</div><div className="mt-2 text-2xl font-bold">{todos.length}</div></div>
     <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Target className="h-4 w-4"/> Para trabalhar</div><div className="mt-2 text-2xl font-bold">{pendentes}</div></div>
     <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="h-4 w-4"/> Resolvidos</div><div className="mt-2 text-2xl font-bold">{resolvidos}</div></div>
    </div>
    <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
     <div><h2 className="text-lg font-bold">Revisar uma partida</h2><p className="mt-1 text-sm text-muted-foreground">Depois da partida, registre vários erros observados na mesma revisão. Não precisa escrever um diário longo.</p></div>
     <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Data<input type="date" value={date} onChange={e=>setDate(e.target.value)} className={campo}/></label>
      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Mapa<select value={map} onChange={e=>setMap(e.target.value)} className={campo}>{MAPAS.map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Agente<select value={agent} onChange={e=>setAgent(e.target.value)} className={campo}><option>Jett</option><option>Reyna</option><option>Outro</option></select></label>
      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Resultado<select value={result} onChange={e=>setResult(e.target.value as RevisaoPartida["result"])} className={campo}><option>Vitória</option><option>Derrota</option><option>Empate</option><option>Não informado</option></select></label>
     </div>
     <label className="block max-w-xs space-y-1 text-xs font-semibold text-muted-foreground">RR ganho/perdido (opcional)<input value={rr} onChange={e=>setRr(e.target.value)} placeholder="Ex.: -18 ou +22" className={campo}/></label>
     <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4">
      <div><h3 className="font-semibold">Adicionar erro observado</h3><p className="text-xs text-muted-foreground">Selecione uma sugestão rápida ou descreva com suas palavras.</p></div>
      <div className="flex flex-wrap gap-2">{SUGESTOES.map(([cat,titulo])=><button key={titulo} type="button" onClick={()=>setErroAtual(e=>({...e,categoria:cat,titulo}))} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground">{titulo}</button>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">
       <label className="space-y-1 text-xs font-semibold text-muted-foreground">Categoria<select value={erroAtual.categoria} onChange={e=>setErroAtual({...erroAtual,categoria:e.target.value})} className={campo}>{CATEGORIAS.map(x=><option key={x}>{x}</option>)}</select></label>
       <label className="space-y-1 text-xs font-semibold text-muted-foreground">Erro principal<input value={erroAtual.titulo} onChange={e=>setErroAtual({...erroAtual,titulo:e.target.value})} placeholder="Ex.: mira passou da cabeça" className={campo}/></label>
       <label className="space-y-1 text-xs font-semibold text-muted-foreground">Quantas vezes?<select value={erroAtual.frequencia} onChange={e=>setErroAtual({...erroAtual,frequencia:e.target.value as FrequenciaErroPartida})} className={campo}><option>1 vez</option><option>2–3 vezes</option><option>4+ vezes</option></select></label>
       <label className="space-y-1 text-xs font-semibold text-muted-foreground">Prioridade<select value={erroAtual.prioridade} onChange={e=>setErroAtual({...erroAtual,prioridade:e.target.value as NovoErroPartida["prioridade"]})} className={campo}><option>Alta</option><option>Média</option><option>Baixa</option></select></label>
       <label className="space-y-1 text-xs font-semibold text-muted-foreground sm:col-span-2">Contexto (opcional)<textarea value={erroAtual.contexto} onChange={e=>setErroAtual({...erroAtual,contexto:e.target.value})} placeholder="Ex.: errei o primeiro tiro saindo da A Main e puxei demais a mira." className={campo+" min-h-20 resize-y"}/></label>
       <label className="space-y-1 text-xs font-semibold text-muted-foreground sm:col-span-2">Próxima ação (opcional)<input value={erroAtual.acao} onChange={e=>setErroAtual({...erroAtual,acao:e.target.value})} placeholder="Ex.: praticar microajuste e confirmar a mira antes do tiro." className={campo}/></label>
      </div>
      <div className="flex justify-end"><button type="button" onClick={adicionarErro} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90"><Plus className="h-4 w-4"/> Adicionar erro</button></div>
     </div>
     {rascunho.length>0&&<div className="space-y-2"><h3 className="text-sm font-semibold">Erros nesta revisão ({rascunho.length})</h3>{rascunho.map((e,i)=><div key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"><div><div className="text-xs text-muted-foreground">{e.categoria} · {e.frequencia} · Prioridade {e.prioridade}</div><div className="text-sm font-semibold">{e.titulo}</div>{e.contexto?<p className="mt-1 text-xs text-muted-foreground">{e.contexto}</p>:null}</div><button type="button" onClick={()=>setRascunho(a=>a.filter((_,idx)=>idx!==i))} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-red-400" aria-label="Remover erro"><Trash2 className="h-4 w-4"/></button></div>)}</div>}
     {notice&&<p className="text-sm text-primary">{notice}</p>}
     <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><span className="text-xs text-muted-foreground">O histórico fica salvo no ValkAim e pode ser exportado no backup.</span><button onClick={salvarPartida} disabled={!rascunho.length} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">Salvar revisão da partida</button></div>
    </section>
    <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
     <div className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary"/><div><h2 className="font-bold">O que mais precisa melhorar</h2><p className="text-xs text-muted-foreground">Erros que se repetem nas revisões registradas.</p></div></div>
     {plano.length===0?<p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Seu plano de melhoria aparecerá aqui conforme você registrar as partidas.</p>:<div className="grid gap-3 md:grid-cols-2">{plano.map(item=><article key={item.categoria+"|"+item.titulo} className="rounded-xl border border-border p-4"><div className="flex items-start justify-between gap-2"><span className="text-xs font-semibold text-muted-foreground">{item.categoria}</span><span className="rounded-full bg-secondary px-2 py-1 text-[11px] font-semibold">{item.partidas} partida(s)</span></div><h3 className="mt-2 text-sm font-bold">{item.titulo}</h3><p className="mt-1 text-xs text-muted-foreground">Frequência estimada: {item.ocorrencias.toLocaleString("pt-BR")} · Última ocorrência: {dataBR(item.ultimaData)}</p><p className="mt-2 text-xs">{item.abertos} registro(s) aberto(s) · {item.emTreino} em treino</p></article>)}</div>}
    </section>
    <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
     <h2 className="font-bold">Histórico de revisões</h2>
     {revisoes.length===0?<p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Nenhuma revisão registrada. Após uma partida, adicione os erros observados acima.</p>:revisoes.map(p=><article key={p.id} className="rounded-xl border border-border p-4 space-y-3"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-sm font-bold">{p.map} · {p.agent} · {p.result}</div><div className="text-xs text-muted-foreground">{dataBR(p.date)}{p.rr?" · "+p.rr+" RR":""} · {p.erros.length} erro(s)</div></div><button onClick={()=>excluir(p)} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-red-400" aria-label="Excluir revisão"><Trash2 className="h-4 w-4"/></button></div><div className="space-y-2">{p.erros.map(e=><div key={e.chave} className="grid gap-3 rounded-lg border border-border bg-secondary/20 p-3 sm:grid-cols-[1fr_auto] sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[11px] text-muted-foreground">{e.categoria}</span><span className={"rounded-full border px-2 py-0.5 text-[10px] font-bold "+estiloStatus(e.status)}>{e.status}</span><span className="text-[10px] text-muted-foreground">{e.frequencia} · Prioridade {e.prioridade}</span></div><div className="mt-1 text-sm font-semibold">{e.titulo}</div>{e.contexto?<p className="mt-1 text-xs text-muted-foreground">{e.contexto}</p>:null}{e.acao?<p className="mt-1 text-xs text-primary">Próxima ação: {e.acao}</p>:null}</div><select value={e.status} onChange={ev=>atualizarStatusErroPartida(p.id,e.chave,ev.target.value as StatusErroPartida)} className="rounded-lg border border-border bg-card px-2.5 py-2 text-xs font-semibold"><option>Pendente</option><option>Em treino</option><option>Resolvido</option></select></div>)}</div></article>)}
    </section>
   </div>
  </div>
 );
}
