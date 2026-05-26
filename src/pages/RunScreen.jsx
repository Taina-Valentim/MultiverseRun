import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Pause, Square, Volume2, VolumeX, Music } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import RunMap from "../components/RunMap";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const AUDIO_THEMES = [
  { id: "zombie", label: "🧟 Apocalipse Zumbi", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: "cyber", label: "🤖 Guerra Cibernética", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: "galactic", label: "🚀 Guerra Galáctica", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
  { id: "none", label: "Sem tema" },
];

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatPace(paceMinPerKm) {
  if (!isFinite(paceMinPerKm) || paceMinPerKm <= 0 || paceMinPerKm > 60) return "--:--";
  const min = Math.floor(paceMinPerKm);
  const sec = String(Math.round((paceMinPerKm - min) * 60)).padStart(2, "0");
  return `${min}:${sec}`;
}

function formatTime(s) {
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

export default function RunScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [phase, setPhase] = useState("setup");
  const [runType, setRunType] = useState("free");
  const [goalValue, setGoalValue] = useState("");
  const [audioTheme, setAudioTheme] = useState("zombie");
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [coords, setCoords] = useState([]);
  const [currentPos, setCurrentPos] = useState(null);
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [profile, setProfile] = useState(null);
  
  const intervalRef = useRef(null);
  const watchRef = useRef(null);
  const lastPosRef = useRef(null);
  const lastTimeRef = useRef(null);
  const startTimeRef = useRef(null);
  const audioRef = useRef(null);
  const distanceRef = useRef(0);

  useEffect(() => {
    base44.auth.me().then(async (u) => {
      if (!u) return;
      const ps = await base44.entities.FitnessProfile.filter({ user_id: u.id });
      if (ps.length) setProfile(ps);
    });
    return () => {
      stopAudio();
      clearInterval(intervalRef.current);
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    };
  }, []);

  function playAudio(themeId) {
    const theme = AUDIO_THEMES.find((t) => t.id === themeId);
    if (!theme || !theme.url) return;
    stopAudio();
    audioRef.current = new Audio(theme.url);
    audioRef.current.loop = true;
    audioRef.current.volume = 0.5;
    audioRef.current.play().catch(() => {});
  }

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }

  function toggleAudio() {
    const next = !audioEnabled;
    setAudioEnabled(next);
    if (!next) stopAudio();
    else if (phase === "running" && audioTheme !== "none") playAudio(audioTheme);
  }

  const calcCalories = useCallback((durationSec, distM) => {
    const weight = profile?.weight_kg || 70;
    const met = distM / Math.max(durationSec, 1) > 2.8 ? 11.5 : 8.3;
    return (met * weight * (durationSec / 3600)).toFixed(0);
  }, [profile]);

  function startRun() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    setPhase("running");
    setElapsed(0);
    setDistance(0);
    distanceRef.current = 0;
    setCoords([]);
    setMaxSpeed(0);
    setCurrentSpeed(0);
    lastPosRef.current = null;
    lastTimeRef.current = null;
    startTimeRef.current = Date.now();

    if (audioEnabled && audioTheme !== "none") playAudio(audioTheme);

    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);

    if (navigator.geolocation) {
      watchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude: lat, longitude: lng, speed } = pos.coords;
          const now = Date.now();
          const newPos = { lat, lng };
          setCurrentPos([lat, lng]);
          setCoords((prev) => [...prev, newPos]);

          if (lastPosRef.current && lastTimeRef.current) {
            const d = haversine(lastPosRef.current.lat, lastPosRef.current.lng, lat, lng);
            
            distanceRef.current += d;
            setDistance(distanceRef.current);
            
            const dtSec = (now - lastTimeRef.current) / 1000;
            const speedMs = d / Math.max(dtSec, 1);
            const speedKmh = speedMs * 3.6;
            
            setCurrentSpeed(speedKmh);
            setMaxSpeed((prev) => Math.max(prev, speedKmh));
          }
          lastPosRef.current = newPos;
          lastTimeRef.current = now;
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
    }
  }

  function pauseRun() {
    setPhase("paused");
    clearInterval(intervalRef.current);
    stopAudio();
  }

  function resumeRun() {
    setPhase("running");
    const base = elapsed;
    startTimeRef.current = Date.now() - base * 1000;
    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    if (audioEnabled && audioTheme !== "none") playAudio(audioTheme);
  }

  async function stopRun() {
    clearInterval(intervalRef.current);
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    stopAudio();
    setPhase("finished");

    const avgSpeedKmh = elapsed > 0 ? (distance / 1000) / (elapsed / 3600) : 0;
    
    // Tratamento de segurança forte para não quebrar o banco de dados
    const workout = {
      user_id: user?.id,
      date: new Date().toISOString(),
      distance_meters: Math.round(distance) || 0,
      duration_seconds: elapsed || 0,
      avg_speed: parseFloat(avgSpeedKmh.toFixed(2)) || 0,
      max_speed: parseFloat(maxSpeed.toFixed(2)) || 0,
      calories: parseFloat(calcCalories(elapsed, distance)) || 0,
      route_coords: coords || [],
      run_type: runType || "free",
      // Valores opcionais enviados como 'null' no lugar de 'undefined'
      audio_theme: audioTheme !== "none" ? audioTheme : null,
      goal_value: (goalValue && !isNaN(parseFloat(goalValue))) ? parseFloat(goalValue) : null,
    };

    try {
      await base44.entities.Workout.create(workout);
      
      // Só atualiza o XP se tivermos um perfil válido
      if (profile) {
        const xpGained = Math.round(distance / 100) + Math.round(elapsed / 60) * 2;
        await base44.entities.FitnessProfile.update(profile.id, { 
          xp_total: (profile.xp_total || 0) + xpGained 
        });
      }
    } catch (error) {
      console.error("Erro ao salvar corrida", error);
    } finally {
      // Independentemente de dar erro de rede ou não, o usuário vai pro histórico
      navigate("/history");
    }
  }

  function getGoalProgress() {
    if (!goalValue || parseFloat(goalValue) <= 0) return 0; 
    
    if (runType === "distance_goal") return (distance / 1000 / parseFloat(goalValue)) * 100;
    if (runType === "time_goal") return (elapsed / 60 / parseFloat(goalValue)) * 100;
    return 0;
  }

  const avgSpeed = elapsed > 0 ? (distance / 1000) / (elapsed / 3600) : 0;
  const avgPace = distance > 10 ? (elapsed / 60) / (distance / 1000) : 0;
  const currentPace = currentSpeed > 0.5 ? 60 / currentSpeed : 0;
  const cal = calcCalories(elapsed, distance);
  const activeTheme = AUDIO_THEMES.find((t) => t.id === audioTheme);

  if (phase === "setup") {
    return (
      <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
        <h1 className="text-xl font-bold mb-6">Nova Corrida</h1>
        <div className="space-y-5">
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">Tipo de Corrida</label>
            <Select value={runType} onValueChange={setRunType}>
              <SelectTrigger className="bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="free">Corrida Livre</SelectItem>
                <SelectItem value="distance_goal">Meta de Distância (km)</SelectItem>
                <SelectItem value="time_goal">Meta de Tempo (min)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {runType !== "free" && (
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">
                {runType === "distance_goal" ? "Distância (km)" : "Tempo (minutos)"}
              </label>
              <Input type="number" className="bg-card" value={goalValue} onChange={(e) => setGoalValue(e.target.value)} placeholder={runType === "distance_goal" ? "5" : "30"} />
            </div>
          )}
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">Tema do Multiverso</label>
            <Select value={audioTheme} onValueChange={setAudioTheme}>
              <SelectTrigger className="bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>
                {AUDIO_THEMES.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {audioTheme !== "none" && (
            <div className="flex items-center justify-between bg-card rounded-xl p-4 border border-border">
              <div className="flex items-center gap-2">
                {audioEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-muted-foreground" />}
                <span className="text-sm">Áudio imersivo</span>
              </div>
              <Switch checked={audioEnabled} onCheckedChange={setAudioEnabled} />
            </div>
          )}
          <button
            onClick={startRun}
            className="w-full h-16 rounded-2xl bg-primary text-primary-foreground font-bold text-lg flex items-center justify-center gap-3 neon-pulse transition-transform active:scale-95"
          >
            <Play className="w-6 h-6" /> INICIAR CORRIDA
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-4 max-w-lg mx-auto space-y-4">
      {audioTheme !== "none" && (
        <div className="flex items-center justify-between bg-card rounded-xl px-4 py-2 border border-border">
          <div className="flex items-center gap-2 text-xs text-primary">
            <Music className="w-3.5 h-3.5" />
            <span>{activeTheme?.label}</span>
          </div>
          <button onClick={toggleAudio} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            {audioEnabled ? <><Volume2 className="w-3.5 h-3.5" /> Silenciar</> : <><VolumeX className="w-3.5 h-3.5" /> Ligar</>}
          </button>
        </div>
      )}

      <div className="text-center">
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Tempo</p>
        <p className="text-5xl font-barlow font-bold tabular-nums neon-glow text-primary">{formatTime(elapsed)}</p>
      </div>

      <RunMap coords={coords} currentPos={currentPos} />

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card rounded-xl p-3 text-center border border-border">
          <p className="text-[10px] text-muted-foreground mb-0.5">Distância</p>
          <p className="text-xl font-barlow font-bold">{(distance / 1000).toFixed(2)}</p>
          <p className="text-[10px] text-muted-foreground">km</p>
        </div>
        <div className="bg-card rounded-xl p-3 text-center border border-border">
          <p className="text-[10px] text-muted-foreground mb-0.5">Vel. Média</p>
          <p className="text-xl font-barlow font-bold">{avgSpeed.toFixed(1)}</p>
          <p className="text-[10px] text-muted-foreground">km/h</p>
        </div>
        <div className="bg-card rounded-xl p-3 text-center border border-border">
          <p className="text-[10px] text-muted-foreground mb-0.5">Calorias</p>
          <p className="text-xl font-barlow font-bold">{cal}</p>
          <p className="text-[10px] text-muted-foreground">kcal</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card rounded-xl p-3 text-center border border-border">
          <p className="text-[10px] text-muted-foreground mb-0.5">Pace Médio</p>
          <p className="text-lg font-barlow font-bold text-primary">{formatPace(avgPace)}</p>
          <p className="text-[10px] text-muted-foreground">min/km</p>
        </div>
        <div className="bg-card rounded-xl p-3 text-center border border-border">
          <p className="text-[10px] text-muted-foreground mb-0.5">Pace Atual</p>
          <p className="text-lg font-barlow font-bold text-primary">{formatPace(currentPace)}</p>
          <p className="text-[10px] text-muted-foreground">min/km</p>
        </div>
        <div className="bg-card rounded-xl p-3 text-center border border-border">
          <p className="text-[10px] text-muted-foreground mb-0.5">Vel. Máx</p>
          <p className="text-lg font-barlow font-bold text-primary">{maxSpeed.toFixed(1)}</p>
          <p className="text-[10px] text-muted-foreground">km/h</p>
        </div>
      </div>

      {runType !== "free" && goalValue && (
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Progresso da meta</span>
            <span>{Math.min(100, getGoalProgress()).toFixed(0)}%</span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, getGoalProgress())}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-center justify-center gap-4 pt-2">
        {phase === "running" ? (
          <>
            <button onClick={pauseRun} className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center active:scale-95 transition-transform border border-border">
              <Pause className="w-7 h-7 text-foreground" />
            </button>
            <button onClick={stopRun} className="w-20 h-20 rounded-full bg-destructive flex items-center justify-center active:scale-95 transition-transform shadow-lg">
              <Square className="w-8 h-8 text-destructive-foreground" />
            </button>
          </>
        ) : (
          <>
            <button onClick={resumeRun} className="w-20 h-20 rounded-full bg-primary flex items-center justify-center neon-pulse active:scale-95 transition-transform">
              <Play className="w-8 h-8 text-primary-foreground" />
            </button>
            <button onClick={stopRun} className="w-16 h-16 rounded-full bg-destructive flex items-center justify-center active:scale-95 transition-transform border border-border">
              <Square className="w-7 h-7 text-destructive-foreground" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}