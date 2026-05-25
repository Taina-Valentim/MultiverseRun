import { Outlet, Link, useLocation } from "react-router-dom";
import { Home, Play, Clock, Trophy, User } from "lucide-react";

const tabs = [
  { path: "/", icon: Home, label: "Início" },
  { path: "/history", icon: Clock, label: "Histórico" },
  { path: "/run", icon: Play, label: "Correr", isCenter: true },
  { path: "/rankings", icon: Trophy, label: "Ranking" },
  { path: "/profile", icon: User, label: "Perfil" },
];

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <main className="flex-1 pb-20 overflow-y-auto">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
          {tabs.map(({ path, icon: Icon, label, isCenter }) => {
            const active = pathname === path || (path !== "/" && pathname.startsWith(path));
            return (
              <Link
                key={path}
                to={path}
                className={`flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors ${
                  isCenter
                    ? "relative -top-3"
                    : active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isCenter ? (
                  <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center neon-pulse shadow-lg">
                    <Icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                ) : (
                  <Icon className="w-5 h-5" />
                )}
                <span className={isCenter ? "text-primary mt-0.5" : ""}>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}