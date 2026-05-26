import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Zap, Route, Clock, Flame, ChevronRight, Target } from "lucide-react";
import StatCard from "../components/StatCard";
import { base44 } from "@/api/base44Client";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [recentWorkouts, setRecentWorkouts] = useState([]);
  const [stats, setStats] = useState({ distance: 0, time: 0, calories: 0, runs: 0 });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const u = await base44.auth.me();
    if (!u) return;
    setUser(u);
    // Correção: Puxar perfil pelo ID real
    const profiles = await base44.entities.FitnessProfile.filter({ user_id: u.id });
    if (profiles.length > 0) setProfile(profiles);
    
    // Correção: Puxar histórico de corridas pelo ID real
    const workouts = await base44.entities.Workout.filter({ user_id: u.id }, "-date", 50);
    setRecentWorkouts(workouts.slice(0, 5));
    const totalDist = workouts.reduce((s, w) => s + (w.distance_meters || 0), 0);
    const totalTime = workouts.reduce((s, w) => s + (w.duration_seconds || 0), 0);
    const totalCal = workouts.reduce((s, w) => s + (w.calories || 0), 0);
    setStats({ distance: totalDist, time: totalTime, calories: totalCal, runs: workouts.length });
  }

  function formatTime(s) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-muted-foreground text-sm">Bem-vindo de volta,</p>
          <h1 className="text-xl font-bold">{user?.full_name || "Corredor"}</h1>
        </div>
        <div className="flex items-center gap-2 bg-card rounded-full px-3 py-1.5 border border-border">
          <Zap className="w-4 h-4 text-primary" />
          <span className="font-barlow font-bold text-sm">{profile?.xp_total || 0} XP</span>
        </div>
      </div>

      {!profile && (
        <Link to="/profile" className="block mb-6 bg-primary/10 border border-primary/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <Target className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-semibold">Complete seu perfil</p>
              <p className="text-xs text-muted-foreground">Adicione seus dados físicos para metas personalizadas</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
          </div>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard icon={Route} label="Distância" value={(stats.distance / 1000).toFixed(1)} unit="km" />
        <StatCard icon={Clock} label="Tempo" value={formatTime(stats.time)} />
        <StatCard icon={Flame} label="Calorias" value={stats.calories.toFixed(0)} unit="kcal" />
        <StatCard icon={Zap} label="Corridas" value={stats.runs} />
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Corridas Recentes</h2>
        <Link to="/history" className="text-xs text-primary font-medium">Ver tudo</Link>
      </div>

      {recentWorkouts.length === 0 ? (
        <div className="bg-card rounded-xl p-8 border border-border text-center">
          <p className="text-muted-foreground text-sm">Nenhuma corrida ainda.</p>
          <Link to="/run" className="inline-block mt-3 text-primary text-sm font-semibold">Começar agora →</Link>
        </div>
      ) : (
        <div className="space-y-2">
          {recentWorkouts.map((w) => (
            <Link key={w.id} to={`/history/${w.id}`} className="flex items-center gap-4 bg-card rounded-xl p-4 border border-border hover:border-primary/30 transition-colors">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Route className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{(w.distance_meters / 1000).toFixed(2)} km</p>
                <p className="text-xs text-muted-foreground">{new Date(w.date).toLocaleDateString("pt-BR")}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-barlow font-bold">{formatTime(w.duration_seconds)}</p>
                <p className="text-xs text-muted-foreground">{w.avg_speed?.toFixed(1)} km/h</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}