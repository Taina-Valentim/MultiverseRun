import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import html2canvas from "html2canvas";
import { base44 } from "@/api/base44Client";

export default function ShareWorkout() {
  const { workoutId } = useParams();

  const navigate = useNavigate();

  const [workout, setWorkout] = useState(null);
  const [format, setFormat] = useState("square");

  const [show, setShow] = useState({
    distance: true,
    time: true,
    speed: true,
    calories: true,
    map: false,
  });

  const cardRef = useRef(null);

  useEffect(() => {
    async function load() {
      try {
        if (!workoutId) return;

        await base44.auth.me();

        const results = await base44.entities.Workout.filter({
          id: workoutId,
        });

        if (Array.isArray(results) && results.length > 0) {
          setWorkout(results[0]);
        }
      } catch (err) {
        console.error("Erro ao carregar treino:", err);
      }
    }

    load();
  }, [workoutId]);

  async function exportImage() {
    if (!cardRef.current) return;

    const canvas = await html2canvas(cardRef.current, {
      backgroundColor: "#0F0F12",
      scale: 2,
    });

    const link = document.createElement("a");

    link.download = `multiverse-run-${workoutId}.png`;
    link.href = canvas.toDataURL();

    link.click();
  }

  function formatTime(s) {
    if (!s) return "00:00:00";

    const h = String(Math.floor(s / 3600)).padStart(2, "0");
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const sec = String(Math.floor(s % 60)).padStart(2, "0");

    return `${h}:${m}:${sec}`;
  }

  if (!workout) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isStory = format === "story";

  return (
    <div className="px-4 pt-4 pb-4 max-w-lg mx-auto">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-muted-foreground mb-4 hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <h1 className="text-lg font-bold mb-4">
        Compartilhar Treino
      </h1>

      <div className="flex gap-2 mb-4">
        <Button
          variant={format === "square" ? "default" : "outline"}
          size="sm"
          onClick={() => setFormat("square")}
        >
          Post 1:1
        </Button>

        <Button
          variant={format === "story" ? "default" : "outline"}
          size="sm"
          onClick={() => setFormat("story")}
        >
          Story 9:16
        </Button>
      </div>

      <div className="space-y-2 mb-4">
        {Object.entries({
          distance: "Distância",
          time: "Tempo",
          speed: "Velocidade",
          calories: "Calorias",
        }).map(([key, label]) => (
          <div
            key={key}
            className="flex items-center justify-between"
          >
            <span className="text-sm">{label}</span>

            <Switch
              checked={show[key]}
              onCheckedChange={(c) =>
                setShow((p) => ({ ...p, [key]: c }))
              }
            />
          </div>
        ))}
      </div>

      <div className="flex justify-center mb-4 overflow-hidden">
        <div
          ref={cardRef}
          className="flex flex-col items-center justify-center p-6"
          style={{
            width: isStory ? 270 : 300,
            height: isStory ? 480 : 300,
            background:
              "linear-gradient(135deg, #0F0F12 0%, #1E1E24 100%)",
            borderRadius: 16,
          }}
        >
          <p
            className="text-xs tracking-[0.3em] uppercase mb-2"
            style={{ color: "#39FF14" }}
          >
            Multiverse Run
          </p>

          {show.distance && (
            <p
              className="text-3xl font-bold"
              style={{
                fontFamily: "'Barlow Condensed'",
                color: "#fff",
              }}
            >
              {((workout?.distance_meters || 0) / 1000).toFixed(2)} km
            </p>
          )}

          <div
            className={`grid ${
              isStory
                ? "grid-cols-1 gap-3 mt-4"
                : "grid-cols-3 gap-4 mt-3"
            }`}
          >
            {show.time && (
              <div className="text-center">
                <p
                  className="text-lg font-bold"
                  style={{
                    fontFamily: "'Barlow Condensed'",
                    color: "#fff",
                  }}
                >
                  {formatTime(workout?.duration_seconds || 0)}
                </p>

                <p
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: "#888" }}
                >
                  tempo
                </p>
              </div>
            )}

            {show.speed && (
              <div className="text-center">
                <p
                  className="text-lg font-bold"
                  style={{
                    fontFamily: "'Barlow Condensed'",
                    color: "#fff",
                  }}
                >
                  {(workout?.avg_speed || 0).toFixed(1)}
                </p>

                <p
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: "#888" }}
                >
                  km/h
                </p>
              </div>
            )}

            {show.calories && (
              <div className="text-center">
                <p
                  className="text-lg font-bold"
                  style={{
                    fontFamily: "'Barlow Condensed'",
                    color: "#fff",
                  }}
                >
                  {(workout?.calories || 0).toFixed(0)}
                </p>

                <p
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: "#888" }}
                >
                  kcal
                </p>
              </div>
            )}
          </div>

          <p
            className="text-[8px] mt-auto pt-4"
            style={{ color: "#555" }}
          >
            {workout?.date
              ? new Date(workout.date).toLocaleDateString("pt-BR")
              : ""}
          </p>
        </div>
      </div>

      <Button className="w-full" onClick={exportImage}>
        <Download className="w-4 h-4 mr-2" />
        Baixar Imagem
      </Button>
    </div>
  );
}