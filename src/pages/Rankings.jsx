import { useState, useEffect } from "react";
import { Trophy, Zap, Instagram, Globe, MapPin, Map } from "lucide-react";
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
    const u = await base44.auth.me();
    const [allProfiles, userList] = await Promise.all([
      base44.entities.FitnessProfile.list("-xp_total", 200),
      base44.entities.User.list(),
    ]);

    const map = {};
    userList.forEach((usr) => { map[usr.email] = usr; });
    setUsers(map);

    const mine = allProfiles.find((p) => p.created_by === u.email);
    setMyProfile(mine);

    const publicProfiles = allProfiles.filter((p) => p.profile_visibility !== "private");
    setProfiles(publicProfiles);
    setLoading(false);
  }

  function getFiltered() {
    if (tab === "city" && myProfile?.city) {
      return profiles.filter((p) => p.city?.toLowerCase() === myProfile.city.toLowerCase());
    }
    if (tab === "state" && myProfile?.state) {
      return profiles.filter((p) => p.state?.toLowerCase() === myProfile.state.toLowerCase());
    }
    return profiles;
  }

  const filtered = getFiltered();
  const podiumColors = ["text-yellow-400", "text-slate-300", "text-amber-600"];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">Ranking</h1>

      {/* Tabs */}
      <div className="flex bg-card rounded-xl p-1 border border-border mb-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Context label */}
      {tab !== "global" && (
        <p className="text-xs text-muted-foreground mb-3">
          {tab === "city" && myProfile?.city ? `📍 ${myProfile.city}` : tab === "state" && myProfile?.state ? `🗺️ ${myProfile.state}` : "Complete seu perfil para ver o ranking local."}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="bg-card rounded-xl p-8 border border-border text-center">
          <Trophy className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">Nenhum corredor neste ranking ainda.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p, i) => {
            const user = users[p.created_by];
            const isTop3 = i < 3;
            const isMe = p.created_by === myProfile?.created_by;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-3 rounded-xl p-4 border ${
                  isMe ? "bg-primary/10 border-primary/40" : isTop3 ? "bg-card border-primary/20" : "bg-card border-border"
                }`}
              >
                <div className="w-8 text-center shrink-0">
                  {isTop3 ? (
                    <Trophy className={`w-5 h-5 mx-auto ${podiumColors[i]}`} />
                  ) : (
                    <span className="text-sm font-barlow font-bold text-muted-foreground">{i + 1}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {user?.full_name || p.created_by}
                    {isMe && <span className="ml-1.5 text-[10px] text-primary bg-primary/10 rounded-full px-1.5 py-0.5">Você</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{[p.city, p.state].filter(Boolean).join(", ")}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isTop3 && p.instagram_handle && (
                    <a
                      href={`https://instagram.com/${p.instagram_handle.replace("@", "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-400 hover:text-pink-300"
                    >
                      <Instagram className="w-4 h-4" />
                    </a>
                  )}
                  <div className="flex items-center gap-1 bg-primary/10 rounded-full px-2.5 py-1">
                    <Zap className="w-3 h-3 text-primary" />
                    <span className="text-xs font-barlow font-bold text-primary">{p.xp_total || 0}</span>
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