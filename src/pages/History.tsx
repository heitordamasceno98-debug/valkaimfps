import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { 
  Trash2,
  Edit2,
  X,
  Save,
  ArrowRight
} from "lucide-react";
import Header from "@/components/layout/Header";
import ListaPorDia from "@/components/common/ListaPorDia";
import { PERIODOS_HISTORICO, inicioDoPeriodo } from "@/lib/periodo";
import { cn } from "@/lib/utils";

const CHAVE_PERIODO = "valkaim-historico-periodo";
function periodoSalvo(): number {
  try {
    const v = Number(localStorage.getItem(CHAVE_PERIODO));
    return PERIODOS_HISTORICO.some((p) => p.dias === v) ? v : 30;
  } catch {
    return 30;
  }
}
import { 
  getValorantMatches, 
  deleteValorantMatch, 
  updateValorantMatch,
  getAnotacoes,
  getAllThoughtRecords,
  deleteThoughtRecord,
  type AnotacaoDia,
  type ThoughtRecord,
  type ValorantMatchRecord,
} from "@/api/client";

type Aba = 'valorant'|'anotacoes'|'mentalidade';
const ABAS: { id: Aba; nome: string; ativa: string }[] = [
  { id: 'valorant', nome: 'Valorant', ativa: 'border-primary text-primary' },
  { id: 'anotacoes', nome: 'Anotações', ativa: 'border-purple-400 text-purple-400' },
  { id: 'mentalidade', nome: 'Mentalidade', ativa: 'border-sky-400 text-sky-400' },
];

export default function History() {
  const [params, setParams] = useSearchParams();
  const abaDaUrl = params.get('aba') as Aba | null;
  const activeTab: Aba = ABAS.some((a) => a.id === abaDaUrl) ? abaDaUrl! : 'valorant';
  const setActiveTab = (aba: Aba) => setParams(aba === 'valorant' ? {} : { aba }, { replace: true });
  const [anotacoes, setAnotacoes] = useState<AnotacaoDia[]>([]);
  const [mentalidade, setMentalidade] = useState<ThoughtRecord[]>([]);
  
  const [valorantMatches, setValorantMatches] = useState<ValorantMatchRecord[]>([]);
  
  const [editingValorant, setEditingValorant] = useState<ValorantMatchRecord | null>(null);
  const [periodo, setPeriodoState] = useState<number>(periodoSalvo);
  const setPeriodo = (dias: number) => {
    setPeriodoState(dias);
    try {
      localStorage.setItem(CHAVE_PERIODO, String(dias));
    } catch {
      /* sem localStorage: só não lembra */
    }
  };
  const desde = inicioDoPeriodo(periodo);
  const noPeriodo = <T extends { date: string }>(lista: T[]) => (desde ? lista.filter((x) => x.date >= desde) : lista);

  const fetchData = async () => {
    try {
      if (activeTab === 'valorant') {
        const data = await getValorantMatches();
        setValorantMatches(data);
      } else if (activeTab === 'anotacoes') {
        setAnotacoes(await getAnotacoes());
      } else if (activeTab === 'mentalidade') {
        setMentalidade(await getAllThoughtRecords());
      }
    } catch (err) {
      console.error("Failed to fetch history", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleDeleteValorant = async (id: number) => {
    if (!confirm("Deletar esta partida? Isso atualizará o resumo diário.")) return;
    await deleteValorantMatch(id);
    await fetchData();
  };

  const handleDeleteMentalidade = async (id: number) => {
    if (!confirm("Apagar este registro de mentalidade?")) return;
    await deleteThoughtRecord(id);
    await fetchData();
  };

  const handleDeleteAimlab = async (id: number) => {
    if (!confirm("Deletar esta sessão do Aim Lab?")) return;
    await deleteAimlabSession(id);
    await fetchData();
  };

  const handleSaveValorant = async () => {
    if (!editingValorant) return;
    await updateValorantMatch(editingValorant.id, editingValorant);
    setEditingValorant(null);
    await fetchData();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header
        title="Histórico de Treinos"
        subtitle="Partidas, treinos, anotações e mentalidade, dia a dia. Edite ou remova o que entrou errado."
      />

      <div className="p-6 max-w-6xl mx-auto w-full flex-1 overflow-hidden flex flex-col">
        {/* Tabs */}
        <div className="flex gap-2 sm:gap-4 border-b border-border mb-4 overflow-x-auto">
          {ABAS.map((aba) => (
            <button
              key={aba.id}
              onClick={() => setActiveTab(aba.id)}
              className={`px-3 sm:px-4 py-3 font-medium text-sm whitespace-nowrap transition-colors border-b-2 ${
                activeTab === aba.id ? aba.ativa : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {aba.nome}
            </button>
          ))}
        </div>

        {/* Período */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {PERIODOS_HISTORICO.map((p) => (
            <button
              key={p.dias}
              onClick={() => setPeriodo(p.dias)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors",
                periodo === p.dias
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary/40 text-muted-foreground border-border hover:text-foreground",
              )}
            >
              {p.nome}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-2 pb-10">
          {activeTab === 'valorant' && (
            <ListaPorDia
              itens={noPeriodo(valorantMatches)}
              vazio="Nenhuma partida nesse período."
              resumo={(dia) => {
                const dms = dia.filter((m) => m.match_type.toLowerCase() === "dm").length;
                return `${dms} DM${dms === 1 ? "" : "s"} · ${dia.length - dms} comp${dia.length - dms === 1 ? "" : "s"}`;
              }}
              renderItem={match => (
                <div key={match.id} className="bg-secondary/30 border border-border px-4 py-3 rounded-lg flex items-center justify-between group">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold flex items-center gap-2">
                      {match.map || "Mapa Desconhecido"} 
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded font-bold uppercase">{match.match_type}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">
                      KDA: {match.kda} | HS: {match.hs_percent}% | Score: {match.score || 0}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditingValorant(match)} className="p-2 bg-secondary rounded hover:text-primary transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteValorant(match.id)} className="p-2 bg-secondary rounded hover:text-red-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            />
          )}
          
          {activeTab === 'anotacoes' && (
            <ListaPorDia
              itens={noPeriodo(anotacoes)}
              vazio="Nenhuma anotação nesse período. Escreva no painel, em Anotações Diárias, e clique em Salvar Anotações."
              resumo={(dia) => (dia[0].vod_minutes ? `${Math.round(dia[0].vod_minutes)} min de estudo` : "anotação")}
              renderItem={(n) => (
                <p key={n.id} className="bg-secondary/30 border border-border px-4 py-3 rounded-lg text-sm whitespace-pre-wrap break-words">
                  {n.texto}
                </p>
              )}
            />
          )}

          {activeTab === 'mentalidade' && (
            <ListaPorDia
              itens={noPeriodo(mentalidade)}
              vazio="Nenhum registro de mentalidade nesse período. Registre no painel, em Diário de Mentalidade."
              resumo={(dia) => `${dia.length} registro(s)`}
              renderItem={(r) => (
                <div key={r.id} className="bg-secondary/30 border border-border px-4 py-3 rounded-lg group flex items-start gap-3">
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2 items-start text-xs">
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-muted-foreground mb-0.5">Pensamento</span>
                      <p className="text-rose-300 whitespace-pre-wrap break-words">{r.negative_thought}</p>
                    </div>
                    <ArrowRight className="hidden md:block w-3.5 h-3.5 mt-4 text-muted-foreground" />
                    <div className="space-y-1.5">
                      <span className="block text-[10px] uppercase font-bold text-muted-foreground">Prova</span>
                      {r.evidence_text && <p className="text-amber-200 whitespace-pre-wrap break-words">{r.evidence_text}</p>}
                      {r.evidence_image_url && (
                        <a href={r.evidence_image_url} target="_blank" rel="noreferrer">
                          <img src={r.evidence_image_url} alt="Prova" className="max-h-28 rounded-lg border border-border object-cover" />
                        </a>
                      )}
                      {!r.evidence_text && !r.evidence_image_url && <p className="text-muted-foreground">–</p>}
                    </div>
                    <ArrowRight className="hidden md:block w-3.5 h-3.5 mt-4 text-muted-foreground" />
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-muted-foreground mb-0.5">Pensamento útil</span>
                      <p className="text-emerald-300 whitespace-pre-wrap break-words">{r.useful_thought}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteMentalidade(r.id)} className="p-2 bg-secondary rounded hover:text-red-400 transition-colors opacity-50 group-hover:opacity-100" title="Apagar">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            />
          )}
        </div>
      </div>

      {/* Edit Modal Valorant */}
      {editingValorant && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Editar Partida</h3>
              <button onClick={() => setEditingValorant(null)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Mapa</label>
                <input 
                  className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                  value={editingValorant.map || ''} 
                  onChange={e => setEditingValorant({...editingValorant, map: e.target.value})} 
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">KDA</label>
                <input 
                  className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                  value={editingValorant.kda || ''} 
                  onChange={e => setEditingValorant({...editingValorant, kda: e.target.value})} 
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">HS %</label>
                  <input 
                    type="number"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingValorant.hs_percent || 0} 
                    onChange={e => setEditingValorant({...editingValorant, hs_percent: parseFloat(e.target.value)})} 
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Score / RR</label>
                  <input 
                    type="number"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingValorant.score || 0} 
                    onChange={e => setEditingValorant({...editingValorant, score: parseInt(e.target.value)})} 
                  />
                </div>
              </div>
            </div>
            
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setEditingValorant(null)} className="px-4 py-2 bg-secondary text-foreground rounded-lg font-medium">Cancelar</button>
              <button onClick={handleSaveValorant} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium flex items-center gap-2">
                <Save className="w-4 h-4" /> Salvar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
