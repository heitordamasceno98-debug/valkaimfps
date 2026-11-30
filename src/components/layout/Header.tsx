import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HardDrive } from "lucide-react";
import { aoMudar, estadoArquivo, ultimoBackup } from "@/data/store";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

/** Dias desde o último backup baixado ou gravado no arquivo ligado. */
function diasSemBackup(): number | null {
  const arq = estadoArquivo();
  const datas = [arq.ultimaGravacao, ultimoBackup()].filter(Boolean) as string[];
  if (!datas.length) return null;
  const ultimo = Math.max(...datas.map((d) => new Date(d).getTime()));
  return Math.floor((Date.now() - ultimo) / 86_400_000);
}

export default function Header({ title, subtitle }: HeaderProps) {
  const [, tick] = useState(0);
  useEffect(() => aoMudar(() => tick((n) => n + 1)), []);

  const arq = estadoArquivo();
  const dias = diasSemBackup();
  const ok = (arq.nome && !arq.precisaPermissao) || (dias !== null && dias < 7);
  const texto = arq.nome && !arq.precisaPermissao
    ? `Salvando em ${arq.nome}`
    : dias === null
      ? "Sem backup ainda"
      : `Backup há ${dias} dia${dias === 1 ? "" : "s"}`;

  return (
    <header className="flex items-center justify-between py-2 gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: "hsl(var(--foreground))" }}>
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {subtitle}
          </p>
        )}
      </div>

      <Link
        to="/settings"
        className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium shrink-0"
        style={{
          backgroundColor: "hsla(var(--secondary) / 0.6)",
          border: "1px solid hsl(var(--border))",
          color: ok ? "hsl(142 72% 49%)" : "hsl(38 92% 50%)",
        }}
        title="Seus dados ficam neste navegador. Clique para baixar ou ligar um arquivo de backup."
      >
        <HardDrive className="w-3.5 h-3.5" />
        {texto}
      </Link>
    </header>
  );
}
