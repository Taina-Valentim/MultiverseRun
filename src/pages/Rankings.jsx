import { useState, useEffect } from "react";
import {
  Trophy,
  Zap,
  Instagram,
  Globe,
  MapPin,
  Map,
} from "lucide-react";

import { base44 } from "@/api/base44Client";

const TABS = [
  { id: "city", label: "Cidade", icon: MapPin },
  { id: "state", label: "Estado", icon: Map },
  { id: "global", label: "Global", icon: Globe },
];

export default function Rankings() {
  const [profiles, setProfiles] = useState([]);
  const [myProfile, setMyProfile] = useState(null);

  const [users, setUsers] = useState({});

  const [tab, setTab] = useState("city");

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setLoading(true);

      const u = await base44.auth.me();

      // busca TODOS os perfis
      const [allProfiles, userList] = await Promise.all([
        base44.entities.FitnessProfile.list(),
        base44.entities.User.list(),
      ]);

      // map de usuários
      const userMap = {};

      userList.forEach((usr) => {
        if (usr.id) {
          userMap[usr.id] = usr;
        }
      });

      setUsers(userMap);

      // meu perfil
      const mine =
        allProfiles.find(
          (p) => p.user_id === u.id
        ) || null;

      setMyProfile(mine);


      // somente perfis públicos
      const publicProfiles = allProfiles.filter(
        (p) =>
          p.profile_visibility !== "private"
      );

      // ordena por XP
      const sortedProfiles = [...publicProfiles].sort(
        (a, b) =>
          (b.xp_total || 0) -
          (a.xp_total || 0)
      );

      setProfiles(sortedProfiles);
    } catch (err) {
      console.error(
        "Erro ao carregar ranking:",
        err
      );
    } finally {
      setLoading(false);
    }
  }

  function getFiltered() {
    // GLOBAL
    if (tab === "global") {
      return profiles;
    }

    // CIDADE
    if (
      tab === "city" &&
      myProfile?.city &&
      myProfile?.state
    ) {
      return profiles.filter(
        (p) =>
          p.city &&
          p.state &&
          p.city.toLowerCase().trim() ===
            myProfile.city
              .toLowerCase()
              .trim() &&
          p.state.toLowerCase().trim() ===
            myProfile.state
              .toLowerCase()
              .trim()
      );
    }

    // ESTADO
    if (
      tab === "state" &&
      myProfile?.state
    ) {
      return profiles.filter(
        (p) =>
          p.state &&
          p.state.toLowerCase().trim() ===
            myProfile.state
              .toLowerCase()
              .trim()
      );
    }

    return [];
  }

  const filtered = getFiltered();

  const podiumColors = [
    "text-yellow-400",
    "text-slate-300",
    "text-amber-600",
  ];

  const profileIncomplete =
    !myProfile?.city || !myProfile?.state;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">
        Ranking
      </h1>

      {/* Tabs */}
      <div className="flex bg-card rounded-xl p-1 border border-border mb-4">
        {TABS.map(
          ({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          )
        )}
      </div>

      {/* Contexto */}
      {tab !== "global" && (
        <p className="text-xs text-muted-foreground mb-3">
          {profileIncomplete ? (
            "Complete cidade e estado no seu perfil para ver rankings locais."
          ) : tab === "city" ? (
            <>📍 {myProfile.city}</>
          ) : (
            <>🗺️ {myProfile.state}</>
          )}
        </p>
      )}

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="bg-card rounded-xl p-8 border border-border text-center">
          <Trophy className="w-8 h-8 text-muted-foreground mx-auto mb-2" />

          <p className="text-muted-foreground text-sm">
            Nenhum corredor neste ranking ainda.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p, i) => {
            const user = users[p.user_id] || null;

            const isTop3 = i < 3;

            const isMe = p.user_id === myProfile?.user_id;

            const displayName =
              user?.name ||
              user?.email?.split("@")[0] ||
              p.instagram_handle?.replace("@", "") ||
              "Corredor";

            return (
              <div
                key={p.id}
                className={`flex items-center gap-3 rounded-xl p-4 border ${
                  isMe
                    ? "bg-primary/10 border-primary/40"
                    : isTop3
                    ? "bg-card border-primary/20"
                    : "bg-card border-border"
                }`}
              >
                {/* posição */}
                <div className="w-8 text-center shrink-0">
                  {isTop3 ? (
                    <Trophy
                      className={`w-5 h-5 mx-auto ${podiumColors[i]}`}
                    />
                  ) : (
                    <span className="text-sm font-barlow font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                  )}
                </div>

                {/* infos */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {displayName}

                    {isMe && (
                      <span className="ml-1.5 text-[10px] text-primary bg-primary/10 rounded-full px-1.5 py-0.5">
                        Você
                      </span>
                    )}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {[p.city, p.state]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>

                {/* xp */}
                <div className="flex items-center gap-2 shrink-0">
                  {isTop3 &&
                    p.instagram_handle && (
                      <a
                        href={`https://instagram.com/${p.instagram_handle.replace(
                          "@",
                          ""
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-pink-400 hover:text-pink-300"
                      >
                        <Instagram className="w-4 h-4" />
                      </a>
                    )}

                  <div className="flex items-center gap-1 bg-primary/10 rounded-full px-2.5 py-1">
                    <Zap className="w-3 h-3 text-primary" />

                    <span className="text-xs font-barlow font-bold text-primary">
                      {p?.xp_total || 0}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}