import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Trophy,
  Settings,
  Crosshair,
  ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavItem {
  label: string;
  path: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

const navItems: MobileNavItem[] = [
  { label: "Sistema", path: "/", icon: LayoutDashboard },
  { label: "VALOX", path: "/valox", icon: Crosshair },
  // "Treinos KovaaK's" (/training) saiu do menu: o Histórico já mostra KovaaK's, Aim Lab, Aimbeast e partidas.
  // A página continua no endereço /training.
  { label: "Histórico", path: "/history", icon: Trophy },
  { label: "Erros", path: "/errors", icon: ClipboardList },
  { label: "Ajustes", path: "/settings", icon: Settings },
];

export default function MobileNav() {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-rose-500/20 bg-background/95 px-2 backdrop-blur-xl md:hidden shadow-[0_-5px_25px_rgba(0,0,0,0.6)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === "/"}
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl py-1 px-3 text-[11px] font-medium transition-all duration-200 active:scale-95",
              isActive
                ? "text-rose-400 font-bold drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]"
                : "text-muted-foreground hover:text-foreground"
            )
          }
        >
          {({ isActive }) => (
            <>
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg transition-all",
                  isActive ? "bg-rose-500/20 border border-rose-500/40" : "bg-transparent"
                )}
              >
                <item.icon className="h-4 w-4" />
              </div>
              <span className="leading-none">{item.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
