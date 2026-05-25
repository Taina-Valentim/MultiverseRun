import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Route, Clock, Zap, Flame, TrendingUp, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatCard from "../components/StatCard";
import { base44 } from "@/api/base44Client";

export default function WorkoutDetail() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(null);

  function formatPace(distM, durSec) {
    if (!distM || distM < 10 || !durSec) return "--:--";
    const paceMin = (durSec / 60) / (distM / 1000);
    const min = Math.floor(paceMin);
    const sec = String(Math.round((paceMin - min) * 60)).padStart(2, "0");
    return `${min}:${sec}`;
  }

  useEffect(() => {
    base44.entities.Workout.get(workoutId).then(setWorkout);
  }, [workoutId]);

  if (!workout) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  function formatTime(s) {
    const h = String(Math.floor(s / 3600)).padStart(2, "0");
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const sec = String(s % 60).padStart(2, "0");
    return `${h}:${m}:${sec}`;
  }

  return (
    <div className="px-4 pt-4 pb-4 max-w-lg mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground mb-4 hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <div className="text-center mb-6">
        <p className="text-xs text-muted-foreground">{new Date(workout.date).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        <p className="text-4xl font-barlow font-bold text-primary mt-1">{(workout.distance_meters / 1000).toFixed(2)} km</p>
        <p className="text-lg font-barlow text-muted-foreground">{formatTime(workout.duration_seconds)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard icon={Zap} label="Vel. Média" value={workout.avg_speed?.toFixed(1)} unit="km/h" />
        <StatCard icon={TrendingUp} label="Vel. Máx" value={workout.max_speed?.toFixed(1)} unit="km/h" />
        <StatCard icon={Flame} label="Calorias" value={workout.calories?.toFixed(0)} unit="kcal" />
        <StatCard icon={TrendingUp} label="Vel. Máx" value={workout.max_speed?.toFixed(1)} unit="km/h" />
        <StatCard icon={Route} label="Pace Médio" value={formatPace(workout.distance_meters, workout.duration_seconds)} unit="min/km" />
      </div>

      {workout.audio_theme && (
        <div className="bg-card rounded-xl p-4 border border-border mb-6 text-center">
          <p className="text-xs text-muted-foreground mb-1">Tema do Multiverso</p>
          <p className="text-sm font-semibold capitalize">{workout.audio_theme}</p>
        </div>
      )}

      <Button variant="outline" className="w-full" onClick={() => navigate(`/share/${workout.id}`)}>
        <Share2 className="w-4 h-4 mr-2" /> Compartilhar Treino
      </Button>
    </div>
  );
}