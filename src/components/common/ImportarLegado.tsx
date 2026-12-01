import { useRef, useState } from "react";
import { Database, Loader2, Upload } from "lucide-react";
import { importarLegado, lerBancoLegado, type DadosLegado, type ResultadoLegado } from "@/data/legado";

const botao = "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50";

/** Cartão das Configurações para trazer os dados do ValkAim antigo (valkaim.db). */
export default function ImportarLegado({
  avisar,
  aoImportar,
}: {
  avisar: (tipo: "ok" | "erro", texto: string) => void;
  aoImportar: () => void;
}) {
  const bancoInput = useRef<HTMLInputElement>(null);
  const printsInput = useRef<HTMLInputElement>(null);
  const [banco, setBanco] = useState<File | null>(null);
  const [prints, setPrints] = useState<File[]>([]);
  const [lido, setLido] = useState<DadosLegado | null>(null);
  const [incluirMira, setIncluirMira] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [resultado, setResultado] = useState<ResultadoLegado | null>(null);

  const ler = async (arquivo: File, imagens: File[]) => {
    setOcupado(true);
    setResultado(null);
    try {
      setLido(await lerBancoLegado(new Uint8Array(await arquivo.arrayBuffer()), imagens));
    } catch (e) {
      setLido(null);
      avisar("erro", e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
    }
  };

  const importar = async () => {
    if (!lido) return;
    setOcupado(true);
    try {
      const r = await importarLegado(lido, { incluirMira });
      setResultado(r);
      setLido(null);
      setBanco(null);
      setPrints([]);
      avisar("ok", "Dados do ValkAim antigo importados.");
      aoImportar();
    } catch (e) {
      avisar("erro", e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
    }
  };

  const comPrint = lido?.mentalidade.filter((m) => m.evidence_image_url).length ?? 0;
  const linhas: [string, number][] = lido
    ? [
        ["Dias do diário (sono, água, cardio, VOD...)", lido.diario.length],
        ["Treinos de força", lido.treino_forca.length],
        ["Registros de mentalidade", lido.mentalidade.length],
        ["Testes de reação", lido.reacao.length],
        ["Partidas", lido.partidas.length],
        ["Cenários de aquecimento", lido.aquecimento.length],
      ]
    : [];

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Para quem usava a versão antiga, que rodava num servidor. Escolha o arquivo <code>valkaim.db</code> e, se quiser
        os prints do diário de mentalidade, a pasta <code>vod_screenshots</code>. O que já estiver aqui não é apagado:
        dias que já existem só ganham os campos que estavam vazios. Tokens e chaves de API do banco antigo são ignorados.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => bancoInput.current?.click()}
          disabled={ocupado}
          className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          {ocupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
          {banco ? "Trocar o valkaim.db" : "Escolher o valkaim.db"}
        </button>
        <button
          onClick={() => printsInput.current?.click()}
          disabled={ocupado}
          className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
        >
          <Upload className="w-3.5 h-3.5" /> {prints.length ? `${prints.length} print(s) escolhido(s)` : "Pasta de prints (opcional)"}
        </button>
        {banco && <span className="text-xs text-muted-foreground">{banco.name}</span>}
        <input
          ref={bancoInput}
          type="file"
          accept=".db,.sqlite,.sqlite3"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBanco(f);
            ler(f, prints);
          }}
        />
        <input
          ref={printsInput}
          type="file"
          multiple
          // @ts-expect-error: atributo não padrão, aceito pelos navegadores
          webkitdirectory=""
          className="hidden"
          onChange={(e) => {
            const imagens = Array.from(e.target.files ?? []).filter((f) => /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name));
            e.target.value = "";
            setPrints(imagens);
            if (banco) ler(banco, imagens);
          }}
        />
      </div>

      {lido && (
        <div className="text-xs rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
          <div className="font-bold text-foreground">Encontrado no arquivo:</div>
          <ul className="space-y-0.5">
            {linhas.map(([nome, n]) => (
              <li key={nome}>
                {nome}: <strong>{n}</strong>
              </li>
            ))}
            {lido.metas && <li>Metas e perfil</li>}
          </ul>
          {lido.printsFaltando > 0 && (
            <p className="text-amber-400">
              {lido.printsFaltando} print(s) da mentalidade não foram achados
              {prints.length ? " na pasta escolhida" : ". Escolha a pasta vod_screenshots para trazer junto"}. Sem o print, o
              registro entra só com o texto.
            </p>
          )}
          {comPrint > 0 && <p className="text-emerald-400">{comPrint} print(s) vão junto.</p>}
          {lido.kovaaks.length + lido.aimlab.length > 0 && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={incluirMira} onChange={(e) => setIncluirMira(e.target.checked)} />
              Trazer também {lido.kovaaks.length + lido.aimlab.length} run(s) de KovaaK's e Aim Lab (deixe desmarcado se já
              importou direto do jogo)
            </label>
          )}
          <button
            onClick={importar}
            disabled={ocupado}
            className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
          >
            Importar
          </button>
        </div>
      )}

      {resultado && (
        <div className="text-xs rounded-xl border border-border bg-secondary/20 p-3">
          Importado: {resultado.dias} dia(s) novo(s)
          {resultado.diasCompletados ? `, ${resultado.diasCompletados} dia(s) completado(s)` : ""}, {resultado.treinos}{" "}
          treino(s) de força, {resultado.mentalidade} registro(s) de mentalidade, {resultado.reacao} teste(s) de reação,{" "}
          {resultado.partidas} partida(s), {resultado.aquecimento} cenário(s) de aquecimento
          {resultado.mira ? `, ${resultado.mira} run(s) de mira` : ""}.
        </div>
      )}
    </div>
  );
}
