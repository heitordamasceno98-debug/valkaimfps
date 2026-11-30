import { useEffect, useState } from "react";
import { ClipboardList, Target, Clock, Trophy } from "lucide-react";
import Header from "@/components/layout/Header";
import { getKovaaksSessions } from "@/api/client";
import type { KovaaksSession } from "@/api/client";

export default function TrainingLog() {
  const [sessions, setSessions] = useState<KovaaksSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSessions() {
      try {
        const data = await getKovaaksSessions();
        setSessions(data);
      } catch (err) {
        console.error("Failed to load KovaaK's sessions", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSessions();
  }, []);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <Header title="Training Log (KovaaK's)" subtitle="Histórico de cenários extraídos" />

      <div className="p-6 max-w-6xl space-y-6">
        
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-card border border-border rounded-xl animate-pulse" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border px-6 py-20 bg-card border-border">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <ClipboardList className="h-8 w-8 text-primary" />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-foreground">
              Nenhum dado encontrado
            </h2>
            <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
              Rode o script KovaaK's Auto-Sync no seu Windows para importar suas sessões de mira!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map((session) => (
              <div 
                key={session.id} 
                className="flex flex-col gap-3 rounded-xl border p-5 bg-card border-border hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-blue-500" />
                    <span className="font-semibold text-foreground">{session.scenario_name}</span>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground bg-secondary px-2 py-1 rounded">
                    {session.date}
                  </span>
                </div>
                
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Score</span>
                    <span className="text-lg font-bold text-foreground flex items-center gap-1">
                      <Trophy className="w-4 h-4 text-yellow-500" />
                      {session.score}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Tempo</span>
                    <span className="text-lg font-bold text-foreground flex items-center gap-1">
                      {session.play_time_minutes}m
                      <Clock className="w-4 h-4 text-muted-foreground" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
