import { NavLink } from "react-router-dom";
import {
  Crosshair,
  LayoutDashboard,
  Settings,
  History,
  Radar,
  ExternalLink,
  Crosshair as AimIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
import { REPO_URL, VERSAO_APP } from "@/lib/site";
import { BotaoModo } from "@/components/common/TemaControles";

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

const navItems: NavItem[] = [
  { label: "Painel", path: "/", icon: LayoutDashboard },
  { label: "VALOX", path: "/valox", icon: AimIcon },
  { label: "Histórico", path: "/history", icon: History },
  // "Treinos KovaaK's" (/training) saiu do menu: o Histórico já mostra KovaaK's, Aim Lab, Aimbeast e partidas.
  // A página continua no endereço /training.
  { label: "Análise de mira", path: "/analise", icon: Radar },
  { label: "Dados e ajustes", path: "/settings", icon: Settings },
];

export default function Sidebar() {
  return (
    <aside
      className="fixed left-0 top-0 z-40 hidden md:flex h-screen w-[260px] flex-col border-r"
      style={{
        backgroundColor: "hsl(var(--sidebar-background))",
        borderColor: "hsl(var(--border))",
      }}
    >
      {/* ── Brand ─────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-6 py-6">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{
            background:
              "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))",
          }}
        >
          <Crosshair className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">
          <span style={{ color: "hsl(var(--primary))" }}>Valk</span>
          <span style={{ color: "hsl(var(--accent))" }}>Aim</span>
        </h1>
      </div>

      {/* ── Divider ───────────────────────────────────── */}
      <div
        className="mx-4 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, hsl(var(--border)), transparent)",
        }}
      />

      {/* ── Navigation ────────────────────────────────── */}
      <nav className="mt-4 flex flex-1 flex-col gap-1 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "nav-active"
                  : "nav-inactive",
              )
            }
            style={({ isActive }) =>
              isActive
                ? {
                    backgroundColor: "hsla(var(--primary) / 0.12)",
                    color: "hsl(var(--primary))",
                    borderLeft: "3px solid hsl(var(--primary))",
                  }
                : {
                    color: "hsl(var(--sidebar-foreground))",
                    borderLeft: "3px solid transparent",
                  }
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className="h-[18px] w-[18px] shrink-0 transition-colors duration-200"
                  style={{
                    color: isActive
                      ? "hsl(var(--primary))"
                      : "hsl(var(--muted-foreground))",
                  }}
                />
                <span>{item.label}</span>

                {/* Hover glow — visible only when inactive */}
                {!isActive && (
                  <span
                    className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                    style={{
                      backgroundColor: "hsla(var(--primary) / 0.06)",
                    }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── Footer ────────────────────────────────────── */}
      <div className="px-4 py-3 border-t flex flex-col gap-2" style={{ borderColor: "hsl(var(--border))" }}>
        {REPO_URL && (
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors group"
            title="Ver o código-fonte do ValkAim"
          >
            <span>Código aberto</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
          </a>
        )}
        <p className="px-3 text-[10px] leading-snug" style={{ color: "hsl(var(--muted-foreground))" }}>
          Seus dados ficam só neste navegador. ValkAim não é endossado pela Riot Games.
        </p>
        <div className="flex items-center justify-between px-3">
          <p className="text-[11px] font-medium" style={{ color: "hsl(var(--muted-foreground))" }}>
            v{VERSAO_APP}
          </p>
          <BotaoModo className="-mr-2" />
        </div>
      </div>
    </aside>
  );
}
