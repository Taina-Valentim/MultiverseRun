import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Route, Clock, Flame, Zap } from "lucide-react";
import { base44 } from "@/api/base44Client";

// Função de segurança que transforma qualquer dado corrompido do banco em número
const safeNum = (val) => isNaN(Number(val)) ? 0 : Number(val);

export default function History() {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const u = await base44.auth.me();
        if (!u || !u.id) {
          if (isMounted) setLoading(false);
          return;
        }

        const w = await base44.entities.Workout.filter({ user_id: u.id }, "-date", 100);
        
        if (isMounted) {
          setWorkouts(Array.isArray(w) ? w : []);
        }
      } catch (error) {
        console.error("Erro ao carregar o histórico:", error);
        if (isMounted) setWorkouts([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => { isMounted = false; };
  }, []);

  function formatTime(s) {
    const numS = safeNum(s);
    const h = Math.floor(numS / 3600);
    const m = Math.floor((numS % 3600) / 60);
    const sec = Math.floor(numS % 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m ${sec}s`;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const safeWorkouts = Array.isArray(workouts) ? workouts : [];

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-6">Histórico de Corridas</h1>
      {safeWorkouts.length === 0 ? (
        <div className="bg-card rounded-xl p-8 border border-border text-center">
          <p className="text-muted-foreground">Nenhuma corrida registrada ainda.</p>
          <Link to="/run" className="text-primary text-sm font-semibold mt-2 inline-block">Comece agora →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {safeWorkouts.map((w) => {
            if (!w || !w.id) return null;
            
            // Tratamento de segurança contra dados corrompidos no banco
            const dist = safeNum(w.distance_meters);
            const spd = safeNum(w.avg_speed);
            const cal = safeNum(w.calories);
            
            return (
              <Link key={w.id} to={`/history/${w.id}`} className="block bg-card rounded-xl p-4 border border-border hover:border-primary/30 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-muted-foreground">
                    {w.date ? new Date(w.date).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }) : "Data Indisponível"}
                  </span>
                  {w.audio_theme && <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{w.audio_theme}</span>}
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <Route className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                    <p className="text-sm font-barlow font-bold">{(dist / 1000).toFixed(2)}</p>
                    <p className="text-[10px] text-muted-foreground">km</p>
                  </div>
                  <div>
                    <Clock className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                    <p className="text-sm font-barlow font-bold">{formatTime(w.duration_seconds)}</p>
                    <p className="text-[10px] text-muted-foreground">tempo</p>
                  </div>
                  <div>
                    <Zap className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                    <p className="text-sm font-barlow font-bold">{spd.toFixed(1)}</p>
                    <p className="text-[10px] text-muted-foreground">km/h</p>
                  </div>
                  <div>
                    <Flame className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                    <p className="text-sm font-barlow font-bold">{cal.toFixed(0)}</p>
                    <p className="text-[10px] text-muted-foreground">kcal</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}