import { useState, useEffect } from "react";
import { 
  Trash2,
  Edit2,
  X,
  Save
} from "lucide-react";
import Header from "@/components/layout/Header";
import { 
  getValorantMatches, 
  getKovaaksSessions, 
  getAimlabSessions,
  getAimbeastSessions,
  deleteAimbeastSession,
  deleteValorantMatch, 
  deleteKovaaksSession,
  deleteAimlabSession,
  updateValorantMatch,
  updateKovaaksSession,
  updateAimlabSession,
  type ValorantMatchRecord,
  type KovaaksSession,
  type AimlabSession,
  type AimbeastSession
} from "@/api/client";

export default function History() {
  const [activeTab, setActiveTab] = useState<'valorant'|'kovaaks'|'aimlab'|'aimbeast'>('valorant');
  
  const [valorantMatches, setValorantMatches] = useState<ValorantMatchRecord[]>([]);
  const [kovaaksSessions, setKovaaksSessions] = useState<KovaaksSession[]>([]);
  const [aimlabSessions, setAimlabSessions] = useState<AimlabSession[]>([]);
  const [aimbeastSessions, setAimbeastSessions] = useState<AimbeastSession[]>([]);
  
  const [editingValorant, setEditingValorant] = useState<ValorantMatchRecord | null>(null);
  const [editingKovaaks, setEditingKovaaks] = useState<KovaaksSession | null>(null);
  const [editingAimlab, setEditingAimlab] = useState<AimlabSession | null>(null);

  const fetchData = async () => {
    try {
      if (activeTab === 'valorant') {
        const data = await getValorantMatches();
        setValorantMatches(data);
      } else if (activeTab === 'kovaaks') {
        const data = await getKovaaksSessions();
        setKovaaksSessions(data);
      } else if (activeTab === 'aimlab') {
        const data = await getAimlabSessions(200);
        setAimlabSessions(data);
      } else if (activeTab === 'aimbeast') {
        setAimbeastSessions(await getAimbeastSessions(300));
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

  const handleDeleteKovaaks = async (id: number) => {
    if (!confirm("Deletar esta sessão?")) return;
    await deleteKovaaksSession(id);
    await fetchData();
  };

  const handleDeleteAimbeast = async (id: number) => {
    if (!confirm("Deletar esta run do Aimbeast? Se ela ainda estiver nos arquivos do jogo, volta na próxima sincronização.")) return;
    await deleteAimbeastSession(id);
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

  const handleSaveKovaaks = async () => {
    if (!editingKovaaks) return;
    await updateKovaaksSession(editingKovaaks.id, editingKovaaks);
    setEditingKovaaks(null);
    await fetchData();
  };

  const handleSaveAimlab = async () => {
    if (!editingAimlab) return;
    await updateAimlabSession(editingAimlab.id, editingAimlab);
    setEditingAimlab(null);
    await fetchData();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header
        title="Histórico de Treinos"
        subtitle="Visualize, edite e remova dados registrados incorretamente."
      />

      <div className="p-6 max-w-6xl mx-auto w-full flex-1 overflow-hidden flex flex-col">
        {/* Tabs */}
        <div className="flex gap-4 border-b border-border mb-6">
          <button 
            onClick={() => setActiveTab('valorant')}
            className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'valorant' 
                ? 'border-primary text-primary' 
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Partidas de Valorant
          </button>
          <button 
            onClick={() => setActiveTab('kovaaks')}
            className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'kovaaks' 
                ? 'border-primary text-primary' 
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Sessões de KovaaK's
          </button>
          <button 
            onClick={() => setActiveTab('aimlab')}
            className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'aimlab' 
                ? 'border-emerald-400 text-emerald-400' 
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Sessões de Aim Lab
          </button>
          <button 
            onClick={() => setActiveTab('aimbeast')}
            className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'aimbeast' 
                ? 'border-purple-400 text-purple-400' 
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Sessões de Aimbeast
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-2 pb-10">
          {activeTab === 'valorant' && (
            <div className="space-y-3">
              {valorantMatches.length === 0 && (
                <div className="text-center p-10 text-muted-foreground">Nenhuma partida registrada.</div>
              )}
              {valorantMatches.map(match => (
                <div key={match.id} className="bg-card border border-border p-4 rounded-xl flex items-center justify-between group">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold flex items-center gap-2">
                      {match.map || "Mapa Desconhecido"} 
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded font-bold uppercase">{match.match_type}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Data: {match.date} | KDA: {match.kda} | HS: {match.hs_percent}% | Score: {match.score || 0}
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
              ))}
            </div>
          )}
          
          {activeTab === 'kovaaks' && (
            <div className="space-y-3">
              {kovaaksSessions.length === 0 && (
                <div className="text-center p-10 text-muted-foreground">Nenhuma sessão registrada.</div>
              )}
              {kovaaksSessions.map(session => (
                <div key={session.id} className="bg-card border border-border p-4 rounded-xl flex items-center justify-between group">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-blue-400">{session.scenario_name}</span>
                    <span className="text-sm text-muted-foreground">
                      Data: {session.date} | Score: {session.score} | Duração: {session.play_time_minutes} min
                    </span>
                  </div>
                  <div className="flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditingKovaaks(session)} className="p-2 bg-secondary rounded hover:text-primary transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteKovaaks(session.id)} className="p-2 bg-secondary rounded hover:text-red-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'aimlab' && (
            <div className="space-y-3">
              {aimlabSessions.length === 0 && (
                <div className="text-center p-10 text-muted-foreground">Nenhuma sessão do Aim Lab registrada.</div>
              )}
              {aimlabSessions.map(session => (
                <div key={session.id} className="bg-card border border-border p-4 rounded-xl flex items-center justify-between group">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-emerald-400">{session.task_name}</span>
                    <span className="text-sm text-muted-foreground">
                      Data: {session.date} | Score: {Math.round(session.score).toLocaleString()} {session.accuracy !== null && session.accuracy !== undefined ? `| Precisão: ${session.accuracy}%` : ''} | Duração: {session.play_time_minutes} min
                    </span>
                  </div>
                  <div className="flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditingAimlab(session)} className="p-2 bg-secondary rounded hover:text-emerald-400 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteAimlab(session.id)} className="p-2 bg-secondary rounded hover:text-red-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'aimbeast' && (
            <div className="space-y-3">
              {aimbeastSessions.length === 0 && (
                <div className="text-center p-10 text-muted-foreground">Nenhuma run do Aimbeast. Importe em Dados e ajustes.</div>
              )}
              {aimbeastSessions.map(session => (
                <div key={session.id} className="bg-card border border-border p-4 rounded-xl flex items-center justify-between group">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-purple-400 flex items-center gap-2">
                      {session.scenario_name}
                      {session.modo && <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded font-bold uppercase">{session.modo}</span>}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Data: {session.date} | Score: {session.score} {session.accuracy !== null && session.accuracy !== undefined ? `| Precisão: ${session.accuracy}%` : ''} | Duração: {session.play_time_minutes} min
                    </span>
                  </div>
                  <div className="flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleDeleteAimbeast(session.id)} className="p-2 bg-secondary rounded hover:text-red-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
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

      {/* Edit Modal Kovaaks */}
      {editingKovaaks && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-blue-400">Editar Sessão</h3>
              <button onClick={() => setEditingKovaaks(null)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Cenário</label>
                <input 
                  className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                  value={editingKovaaks.scenario_name || ''} 
                  onChange={e => setEditingKovaaks({...editingKovaaks, scenario_name: e.target.value})} 
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Score</label>
                  <input 
                    type="number"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingKovaaks.score || 0} 
                    onChange={e => setEditingKovaaks({...editingKovaaks, score: parseFloat(e.target.value)})} 
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Minutos</label>
                  <input 
                    type="number"
                    step="0.1"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingKovaaks.play_time_minutes || 0} 
                    onChange={e => setEditingKovaaks({...editingKovaaks, play_time_minutes: parseFloat(e.target.value)})} 
                  />
                </div>
              </div>
            </div>
            
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setEditingKovaaks(null)} className="px-4 py-2 bg-secondary text-foreground rounded-lg font-medium">Cancelar</button>
              <button onClick={handleSaveKovaaks} className="px-4 py-2 bg-blue-500 text-white hover:bg-blue-600 rounded-lg font-medium flex items-center gap-2">
                <Save className="w-4 h-4" /> Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal Aimlab */}
      {editingAimlab && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-emerald-400">Editar Sessão (Aim Lab)</h3>
              <button onClick={() => setEditingAimlab(null)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Cenário / Tarefa</label>
                <input 
                  className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                  value={editingAimlab.task_name || ''} 
                  onChange={e => setEditingAimlab({...editingAimlab, task_name: e.target.value})} 
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Score</label>
                  <input 
                    type="number"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingAimlab.score || 0} 
                    onChange={e => setEditingAimlab({...editingAimlab, score: parseFloat(e.target.value)})} 
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Precisão %</label>
                  <input 
                    type="number"
                    step="0.1"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingAimlab.accuracy ?? ''} 
                    onChange={e => setEditingAimlab({...editingAimlab, accuracy: e.target.value ? parseFloat(e.target.value) : null})} 
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">Minutos</label>
                  <input 
                    type="number"
                    step="0.1"
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" 
                    value={editingAimlab.play_time_minutes || 0} 
                    onChange={e => setEditingAimlab({...editingAimlab, play_time_minutes: parseFloat(e.target.value)})} 
                  />
                </div>
              </div>
            </div>
            
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setEditingAimlab(null)} className="px-4 py-2 bg-secondary text-foreground rounded-lg font-medium">Cancelar</button>
              <button onClick={handleSaveAimlab} className="px-4 py-2 bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg font-medium flex items-center gap-2">
                <Save className="w-4 h-4" /> Salvar
              </button>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}
