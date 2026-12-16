import { useEffect, useState } from "react";
import { Trash2, Edit2, X, Save } from "lucide-react";
import Header from "@/components/layout/Header";
import ListaPorDia from "@/components/common/ListaPorDia";
import { PERIODOS_HISTORICO, inicioDoPeriodo } from "@/lib/periodo";
import { cn } from "@/lib/utils";
import { getValorantMatches, deleteValorantMatch, updateValorantMatch, type ValorantMatchRecord } from "@/api/client";

const CHAVE_PERIODO = "valkaim-historico-periodo";
function periodoSalvo(): number {
  try {
    const v = Number(localStorage.getItem(CHAVE_PERIODO));
    return PERIODOS_HISTORICO.some((p) => p.dias === v) ? v : 30;
  } catch { return 30; }
}

export default function History() {
  const [matches, setMatches] = useState<ValorantMatchRecord[]>([]);
  const [editing, setEditing] = useState<ValorantMatchRecord | null>(null);
  const [periodo, setPeriodoState] = useState<number>(periodoSalvo);
  const setPeriodo = (dias: number) => {
    setPeriodoState(dias);
    try { localStorage.setItem(CHAVE_PERIODO, String(dias)); } catch { /* filtro local */ }
  };
  const desde = inicioDoPeriodo(periodo);
  const noPeriodo = desde ? matches.filter((item) => item.date >= desde) : matches;

  const fetchData = async () => {
    try { setMatches(await getValorantMatches()); }
    catch (err) { console.error("Falha ao carregar histórico de partidas", err); }
  };
  useEffect(() => { void fetchData(); }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Deletar esta partida? Isso atualizará o resumo diário.")) return;
    await deleteValorantMatch(id);
    await fetchData();
  };
  const handleSave = async () => {
    if (!editing) return;
    await updateValorantMatch(editing.id, editing);
    setEditing(null);
    await fetchData();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Histórico de partidas" subtitle="Resultados do Valorant sincronizados ou registrados manualmente." />
      <div className="p-6 max-w-6xl mx-auto w-full flex-1 overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {PERIODOS_HISTORICO.map((p) => (
            <button key={p.dias} onClick={() => setPeriodo(p.dias)}
              className={cn("px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors",
                periodo === p.dias ? "bg-primary text-primary-foreground border-primary" : "bg-secondary/40 text-muted-foreground border-border hover:text-foreground")}>
              {p.nome}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto pr-2 pb-10">
          <ListaPorDia
            itens={noPeriodo}
            vazio="Nenhuma partida nesse período."
            resumo={(dia) => {
              const dms = dia.filter((m) => m.match_type.toLowerCase() === "dm").length;
              return `${dms} DM${dms === 1 ? "" : "s"} · ${dia.length-dms} comp${dia.length-dms === 1 ? "" : "s"}`;
            }}
            renderItem={(match) => (
              <div key={match.id} className="bg-secondary/30 border border-border px-4 py-3 rounded-lg flex items-center justify-between gap-3 group">
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="font-semibold flex items-center gap-2 flex-wrap">
                    {match.map || "Mapa Desconhecido"}
                    <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded font-bold uppercase">{match.match_type}</span>
                    {match.agent ? <span className="text-xs text-muted-foreground">{match.agent}</span> : null}
                  </span>
                  <span className="text-sm text-muted-foreground">KDA: {match.kda || "—"} | HS: {match.hs_percent ?? "—"}% | Score: {match.score || 0}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setEditing(match)} className="p-2 bg-secondary rounded hover:text-primary transition-colors" aria-label="Editar partida"><Edit2 className="w-4 h-4"/></button>
                  <button onClick={() => handleDelete(match.id)} className="p-2 bg-secondary rounded hover:text-red-400 transition-colors" aria-label="Excluir partida"><Trash2 className="w-4 h-4"/></button>
                </div>
              </div>
            )}
          />
        </div>
      </div>
      {editing && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Editar partida</h3>
              <button onClick={() => setEditing(null)} className="text-muted-foreground hover:text-foreground" aria-label="Fechar"><X className="w-5 h-5"/></button>
            </div>
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-muted-foreground uppercase">Mapa<input className="mt-1 w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" value={editing.map || ""} onChange={(e)=>setEditing({...editing,map:e.target.value})}/></label>
              <label className="block text-xs font-semibold text-muted-foreground uppercase">KDA<input className="mt-1 w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" value={editing.kda || ""} onChange={(e)=>setEditing({...editing,kda:e.target.value})}/></label>
              <div className="flex gap-4">
                <label className="flex-1 text-xs font-semibold text-muted-foreground uppercase">HS %<input type="number" className="mt-1 w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" value={editing.hs_percent || 0} onChange={(e)=>setEditing({...editing,hs_percent:parseFloat(e.target.value)})}/></label>
                <label className="flex-1 text-xs font-semibold text-muted-foreground uppercase">Score / RR<input type="number" className="mt-1 w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm" value={editing.score || 0} onChange={(e)=>setEditing({...editing,score:parseInt(e.target.value)})}/></label>
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={()=>setEditing(null)} className="px-4 py-2 bg-secondary text-foreground rounded-lg font-medium">Cancelar</button>
              <button onClick={handleSave} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium flex items-center gap-2"><Save className="w-4 h-4"/> Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
