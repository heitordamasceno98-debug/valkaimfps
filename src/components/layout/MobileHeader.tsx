import { Link } from "react-router-dom";
import { Crosshair, Sparkles } from "lucide-react";
import { BotaoModo } from "@/components/common/TemaControles";

export default function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-rose-500/20 bg-background/90 px-4 backdrop-blur-xl md:hidden">
      <Link to="/" className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-amber-800 shadow-[0_0_12px_rgba(225,29,72,0.4)]">
          <Crosshair className="h-4 w-4 text-white" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-black tracking-tight text-foreground leading-none">
            <span className="text-rose-400">Valk</span>
            <span className="text-amber-400">Aim</span>
          </span>
          <span className="text-[9px] font-mono tracking-widest text-rose-400/80 uppercase">
            PROTOCOLO ATLETA
          </span>
        </div>
      </Link>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-300">
          <Sparkles className="h-3 w-3 text-rose-400 animate-pulse" />
          <span>PERFORMANCE</span>
        </div>
        <BotaoModo />
      </div>
    </header>
  );
}
