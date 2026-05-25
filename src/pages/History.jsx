import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Route, Clock, Flame, Zap } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function History() {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const u = await base44.auth.me();
    const w = await base44.entities.Workout.filter({ created_by: u.email }, "-date", 100);
    setWorkouts(w);
    setLoading(false);
  }

  function formatTime(s) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m ${sec}s`;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-6">Histórico de Corridas</h1>
      {workouts.length === 0 ? (
        <div className="bg-card rounded-xl p-8 border border-border text-center">
          <p className="text-muted-foreground">Nenhuma corrida registrada ainda.</p>
          <Link to="/run" className="text-primary text-sm font-semibold mt-2 inline-block">Comece agora →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {workouts.map((w) => (
            <Link key={w.id} to={`/history/${w.id}`} className="block bg-card rounded-xl p-4 border border-border hover:border-primary/30 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted-foreground">{new Date(w.date).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" })}</span>
                {w.audio_theme && <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{w.audio_theme}</span>}
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <Route className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                  <p className="text-sm font-barlow font-bold">{(w.distance_meters / 1000).toFixed(2)}</p>
                  <p className="text-[10px] text-muted-foreground">km</p>
                </div>
                <div>
                  <Clock className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                  <p className="text-sm font-barlow font-bold">{formatTime(w.duration_seconds)}</p>
                  <p className="text-[10px] text-muted-foreground">tempo</p>
                </div>
                <div>
                  <Zap className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                  <p className="text-sm font-barlow font-bold">{w.avg_speed?.toFixed(1)}</p>
                  <p className="text-[10px] text-muted-foreground">km/h</p>
                </div>
                <div>
                  <Flame className="w-3.5 h-3.5 text-primary mx-auto mb-0.5" />
                  <p className="text-sm font-barlow font-bold">{w.calories?.toFixed(0)}</p>
                  <p className="text-[10px] text-muted-foreground">kcal</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}