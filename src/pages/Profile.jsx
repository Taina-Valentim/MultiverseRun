import { useState, useEffect } from "react";
import {
  User,
  Save,
  LogOut,
  Shield,
  Zap,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Switch } from "@/components/ui/switch";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { toast } from "sonner";

import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const LGPD_KEY = "mv_lgpd_accepted";

export default function Profile() {
  const { logout } = useAuth();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [showLgpd, setShowLgpd] = useState(false);

  const [form, setForm] = useState({
    birth_date: "",
    height_cm: "",
    weight_kg: "",
    weekly_frequency: "3",
    weekly_intensity: "moderate",
    profile_visibility: "public",
    instagram_handle: "",
    city: "",
    state: "",
    lgpd_consent: false,
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const u = await base44.auth.me();

      setUser(u);

      const ps = await base44.entities.FitnessProfile.filter({
        user_id: u.id,
      });

      const lgpdAccepted =
        localStorage.getItem(LGPD_KEY) === "true";

      // IMPORTANTE:
      // filter() retorna ARRAY
      const existingProfile =
        Array.isArray(ps) && ps.length > 0 ? ps[0] : null;

      if (existingProfile) {
        setProfile(existingProfile);

        setForm({
          birth_date: existingProfile.birth_date || "",

          height_cm:
            existingProfile.height_cm?.toString() || "",

          weight_kg:
            existingProfile.weight_kg?.toString() || "",

          weekly_frequency:
            existingProfile.weekly_frequency?.toString() ||
            "3",

          weekly_intensity:
            existingProfile.weekly_intensity ||
            "moderate",

          profile_visibility:
            existingProfile.profile_visibility ||
            "public",

          instagram_handle:
            existingProfile.instagram_handle || "",

          city: existingProfile.city || "",

          state: existingProfile.state || "",

          lgpd_consent:
            existingProfile.lgpd_consent ||
            lgpdAccepted,
        });
      } else {
        if (!lgpdAccepted) {
          setShowLgpd(true);
        } else {
          setForm((prev) => ({
            ...prev,
            lgpd_consent: true,
          }));
        }
      }
    } catch (err) {
      console.error("Erro ao carregar perfil:", err);

      toast.error("Erro ao carregar perfil");
    }
  }

  function handleLgpdAccept() {
    localStorage.setItem(LGPD_KEY, "true");

    setForm((prev) => ({
      ...prev,
      lgpd_consent: true,
    }));

    setShowLgpd(false);
  }

  async function handleSave() {
    try {
      if (!form.lgpd_consent) {
        setShowLgpd(true);
        return;
      }

      setSaving(true);

      const data = {
        ...form,

        user_id: user.id,

        height_cm: form.height_cm
          ? parseFloat(form.height_cm)
          : null,

        weight_kg: form.weight_kg
          ? parseFloat(form.weight_kg)
          : null,

        weekly_frequency: form.weekly_frequency
          ? parseInt(form.weekly_frequency)
          : 3,
      };

      if (profile?.id) {
        await base44.entities.FitnessProfile.update(
          profile.id,
          data
        );

        // mantém state atualizado
        setProfile((prev) => ({
          ...prev,
          ...data,
        }));
      } else {
        const created =
          await base44.entities.FitnessProfile.create(
            data
          );

        setProfile(created);
      }

      // TOAST DE SUCESSO
      toast.success("Perfil salvo com sucesso!");
    } catch (err) {
      console.error("Erro ao salvar perfil:", err);

      toast.error("Erro ao salvar perfil");
    } finally {
      setSaving(false);
    }
  }

  function update(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  // MELHOR RESOLUÇÃO DO NOME
  const displayName =
    user?.full_name ||
    user?.name ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "Corredor";

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">
          Meu Perfil
        </h1>

        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
        >
          <LogOut className="w-4 h-4 mr-1" />
          Sair
        </Button>
      </div>

      <div className="bg-card rounded-xl p-5 border border-border mb-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-7 h-7 text-primary" />
          </div>

          <div>
            <p className="font-semibold">
              {displayName}
            </p>

            <p className="text-xs text-muted-foreground">
              {user?.email || ""}
            </p>
          </div>
        </div>

        {profile && (
          <div className="flex gap-4">
            <div className="flex items-center gap-1.5 text-sm">
              <Zap className="w-3.5 h-3.5 text-primary" />

              <span className="font-barlow font-bold">
                {profile?.xp_total || 0}
              </span>

              <span className="text-muted-foreground text-xs">
                XP
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-sm">
              <Trophy className="w-3.5 h-3.5 text-primary" />

              <span className="font-barlow font-bold">
                {profile?.trophies || 0}
              </span>

              <span className="text-muted-foreground text-xs">
                Troféus
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Data de Nascimento
            </label>

            <Input
              type="date"
              className="bg-card"
              value={form.birth_date}
              onChange={(e) =>
                update("birth_date", e.target.value)
              }
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Cidade
            </label>

            <Input
              className="bg-card"
              value={form.city}
              onChange={(e) =>
                update("city", e.target.value)
              }
              placeholder="São Paulo"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Estado
            </label>

            <Input
              className="bg-card"
              value={form.state}
              onChange={(e) =>
                update("state", e.target.value)
              }
              placeholder="SP"
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Instagram @
            </label>

            <Input
              className="bg-card"
              value={form.instagram_handle}
              onChange={(e) =>
                update(
                  "instagram_handle",
                  e.target.value
                )
              }
              placeholder="@usuario"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Altura (cm)
            </label>

            <Input
              type="number"
              className="bg-card"
              value={form.height_cm}
              onChange={(e) =>
                update("height_cm", e.target.value)
              }
              placeholder="175"
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Peso (kg)
            </label>

            <Input
              type="number"
              className="bg-card"
              value={form.weight_kg}
              onChange={(e) =>
                update("weight_kg", e.target.value)
              }
              placeholder="70"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Freq. Semanal
            </label>

            <Select
              value={form.weekly_frequency}
              onValueChange={(v) =>
                update("weekly_frequency", v)
              }
            >
              <SelectTrigger className="bg-card">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="1">
                  1x por semana
                </SelectItem>

                <SelectItem value="2">
                  2x por semana
                </SelectItem>

                <SelectItem value="3">
                  3x por semana
                </SelectItem>

                <SelectItem value="4">
                  4x por semana
                </SelectItem>

                <SelectItem value="5">
                  5x por semana
                </SelectItem>

                <SelectItem value="6">
                  6x por semana
                </SelectItem>

                <SelectItem value="7">
                  7x por semana
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Intensidade
            </label>

            <Select
              value={form.weekly_intensity}
              onValueChange={(v) =>
                update("weekly_intensity", v)
              }
            >
              <SelectTrigger className="bg-card">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="light">
                  Leve
                </SelectItem>

                <SelectItem value="moderate">
                  Moderada
                </SelectItem>

                <SelectItem value="heavy">
                  Pesada
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between bg-card rounded-xl p-4 border border-border">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />

            <span className="text-sm">
              Perfil Privado
            </span>
          </div>

          <Switch
            checked={
              form.profile_visibility === "private"
            }
            onCheckedChange={(c) =>
              update(
                "profile_visibility",
                c ? "private" : "public"
              )
            }
          />
        </div>

        {form.profile_visibility === "private" && (
          <p className="text-xs text-muted-foreground bg-card/50 rounded-lg p-3 border border-border">
            Seu perfil ficará oculto no ranking
            e seu Instagram não será exibido.
          </p>
        )}

        <Button
          className="w-full h-12"
          onClick={handleSave}
          disabled={saving}
        >
          <Save className="w-4 h-4 mr-2" />

          {saving
            ? "Salvando..."
            : "Salvar Perfil"}
        </Button>
      </div>

      <Dialog
        open={showLgpd}
        onOpenChange={setShowLgpd}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Proteção de Dados (LGPD)
            </DialogTitle>

            <DialogDescription>
              O Multiverse Run coleta{" "}
              <strong>
                dados de localização GPS
              </strong>{" "}
              e{" "}
              <strong>
                informações físicas
              </strong>{" "}
              (peso, altura, idade) para
              calcular métricas de corrida,
              calorias e gerar metas
              personalizadas.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowLgpd(false)}
            >
              Recusar
            </Button>

            <Button onClick={handleLgpdAccept}>
              Aceitar e Continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}