import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  FolderOpen,
  HardDrive,
  Link2,
  Loader2,
  Palette,
  Smartphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  CloudCog,
  Swords,
  Table,
  Target,
  Trash2,
  Upload,
  User,
  X,
  Bell,
} from "lucide-react";
import Header from "@/components/layout/Header";
import ValorantHenrik from "@/components/common/ValorantHenrik";
import SincronizarAparelhos from "@/components/common/SincronizarAparelhos";
import Notificacoes from "@/components/common/Notificacoes";
import { configNuvem } from "@/data/nuvem";
import { EscolhaTema } from "@/components/common/TemaControles";
import InstalarApp from "@/components/common/InstalarApp";
import AvisoPastaBloqueada from "@/components/common/AvisoPastaBloqueada";
import {
  addWarmupScenario,
  getRoutineConfig,
  getWarmupScenarios,
  removeWarmupScenario,
  resetWarmupScenarios,
  updateRoutineConfig,
} from "@/api/client";
import {
  AREAS_CSV,
  aoMudar,
  apagarTudo,
  baixarBackup,
  baixarCSV,
  desligarArquivo,
  estadoArquivo,
  getDados,
  importarJuntando,
  importarSubstituindo,
  ligarArquivo,
  reautorizarArquivo,
  suportaArquivoLigado,
  ultimoBackup,
  validarArquivo,
  type Metas,
  type ValkData,
} from "@/data/store";
import {
  escolherPasta,
  esquecerPasta,
  importarArquivos,
  pastaLembrada,
  sincronizarPasta,
  suportaPasta,
  type ResultadoImportacao,
} from "@/data/kovaaks";
import {
  escolherPastaAimlab,
  escolherPastaWorkshop,
  esquecerPastaAimlab,
  esquecerPastaWorkshop,
  importarArquivoAimlab,
  importarWorkshopArquivos,
  mapaNomesSalvo,
  pastaAimlabLembrada,
  sincronizarPastaAimlab,
  type ResultadoAimlab,
} from "@/data/aimlab";
import {
  escolherPastaAimbeast,
  esquecerPastaAimbeast,
  importarArquivosAimbeast,
  pastaAimbeastLembrada,
  sincronizarPastaAimbeast,
  type ResultadoAimbeast,
} from "@/data/aimbeast";
import { ultimaAutoSync } from "@/data/autosync";
import { REPO_URL } from "@/lib/site";
import { analisarBackupValoTrack, importarBackupValoTrack } from "@/data/valox";

type Aviso = { tipo: "ok" | "erro"; texto: string } | null;

const CAMPOS_METAS: { chave: keyof Metas; rotulo: string; dica: string; passo: number }[] = [
  { chave: "target_water_ml", rotulo: "Água (ml)", dica: "Padrão: 3000 ml", passo: 250 },
  { chave: "target_aim_minutes", rotulo: "Treino VALOX (min)", dica: "Duração total das sessões registradas no VALOX", passo: 5 },
  { chave: "target_dms", rotulo: "Deathmatches por dia", dica: "DM e ranqueada contam igual; 0 = não acompanho", passo: 1 },
  { chave: "target_comp_matches", rotulo: "Ranqueadas por dia", dica: "Somam com as DMs na meta de partidas; 0 = não acompanho", passo: 1 },
  { chave: "target_vod_minutes", rotulo: "VOD / estudo (min)", dica: "Revisão de partida ou leitura", passo: 5 },
  { chave: "target_cardio_minutes", rotulo: "Cardio (min)", dica: "Esteira, bike, caminhada", passo: 5 },
];

function contar(d: ValkData) {
  return [
    ["dias no diário", d.diario.length],
    ["sessões VALOX", d.valox_sessions.length],
    ["partidas", d.partidas.length],
    ["testes de reação", d.reacao.length],
    ["registros de mentalidade", d.mentalidade.length],
    ["treinos de força", d.treino_forca.length],
  ] as const;
}

function dataHora(iso: string | null) {
  if (!iso) return "nunca";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default function Settings() {
  const [, tick] = useState(0);
  useEffect(() => aoMudar(() => tick((n) => n + 1)), []);

  const [aviso, setAviso] = useState<Aviso>(null);
  const [metas, setMetas] = useState<Metas | null>(null);
  const [cenarios, setCenarios] = useState<{ id: number; scenario_name: string }[]>([]);
  const [novoCenario, setNovoCenario] = useState("");
  const [pasta, setPasta] = useState<string | null>(null);
  const [dicaPasta, setDicaPasta] = useState(false);
  const [kovaaksOcupado, setKovaaksOcupado] = useState(false);
  const [pastaAimlab, setPastaAimlab] = useState<string | null>(null);
  const [aimlabOcupado, setAimlabOcupado] = useState(false);
  const [resultadoAimlab, setResultadoAimlab] = useState<ResultadoAimlab | null>(null);
  const aimlabInput = useRef<HTMLInputElement>(null);
  const [nomesWorkshop, setNomesWorkshop] = useState(0);
  const workshopInput = useRef<HTMLInputElement | null>(null);
  const [pastaAimbeast, setPastaAimbeast] = useState<string | null>(null);
  const [aimbeastOcupado, setAimbeastOcupado] = useState(false);
  const [resultadoAimbeast, setResultadoAimbeast] = useState<ResultadoAimbeast | null>(null);
  const aimbeastInput = useRef<HTMLInputElement>(null);
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);
  const [importando, setImportando] = useState<ValkData | null>(null);
  const backupInput = useRef<HTMLInputElement>(null);
  const valoxBackupInput = useRef<HTMLInputElement>(null);
  const [valoxPreview, setValoxPreview] = useState<{ text: string; sessions: number; exercises: number; dates: string[] } | null>(null);
  const kovaaksInput = useRef<HTMLInputElement>(null);

  const recarregar = async () => {
    setMetas((await getRoutineConfig()) as unknown as Metas);
    setCenarios([...(await getWarmupScenarios())]);
  };

  useEffect(() => {
    recarregar();
    pastaLembrada().then((h) => setPasta(h?.name ?? null));
    pastaAimlabLembrada().then((h) => setPastaAimlab(h?.name ?? null));
    mapaNomesSalvo().then((m) => setNomesWorkshop(Object.keys(m ?? {}).length));
    pastaAimbeastLembrada().then((h) => setPastaAimbeast(h?.name ?? null));
  }, []);

  const avisar = (tipo: "ok" | "erro", texto: string) => {
    setAviso({ tipo, texto });
    setTimeout(() => setAviso(null), 6000);
  };

  const msgErro = (e: unknown) => (e instanceof Error ? e.message : String(e));
  const cancelado = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

  /* ─── Backup ─── */

  const escolherBackup = async (file: File) => {
    try {
      setImportando(validarArquivo(await file.text()));
    } catch (e) {
      avisar("erro", msgErro(e));
    }
  };

  const confirmarImportacao = async (modo: "substituir" | "juntar") => {
    if (!importando) return;
    if (modo === "substituir") {
      await importarSubstituindo(importando);
      avisar("ok", "Backup carregado. Os dados deste navegador foram trocados pelos do arquivo.");
    } else {
      const n = await importarJuntando(importando);
      avisar("ok", `Backup juntado: ${n} registro(s) novo(s) adicionados.`);
    }
    setImportando(null);
    recarregar();
  };

  const escolherBackupValoTrack = async (file: File) => {
    try {
      const text = await file.text();
      const preview = analisarBackupValoTrack(text);
      setValoxPreview({ text, ...preview });
      avisar("ok", "Backup ValoTrack reconhecido. Confira a prévia antes de importar.");
    } catch (e) {
      avisar("erro", msgErro(e));
    }
  };

  const confirmarImportacaoValoTrack = () => {
    if (!valoxPreview) return;
    const resultado = importarBackupValoTrack(valoxPreview.text);
    avisar("ok", "VALOX: " + resultado.adicionadas + " sessão(ões) importada(s), " + resultado.ignoradas + " duplicada(s) ignorada(s), " + resultado.exercicios + " resultado(s) de exercício.");
    setValoxPreview(null);
  };
  const handleLigarArquivo = async () => {
    try {
      await ligarArquivo();
      avisar("ok", "Arquivo ligado. A partir de agora cada mudança é salva nele.");
    } catch (e) {
      if (!cancelado(e)) avisar("erro", msgErro(e));
    }
  };

  const handleApagarTudo = async () => {
    const aviso = configNuvem()
      ? "Apagar TODOS os dados deste navegador? A sincronização está ligada: os outros aparelhos também vão ficar sem os dados. Baixe um backup antes se quiser guardar."
      : "Apagar TODOS os dados deste navegador? Baixe um backup antes se quiser guardar.";
    if (!confirm(aviso)) return;
    await apagarTudo();
    recarregar();
    avisar("ok", "Dados apagados.");
  };

  /* ─── KovaaK's ─── */

  const mostrarResultado = (r: ResultadoImportacao) => {
    setResultado(r);
    avisar(
      "ok",
      `KovaaK's: ${r.novos} run(s) nova(s), ${r.repetidos} já estavam salvas` +
        (r.atualizados ? `, ${r.atualizados} ganharam a duração real.` : "."),
    );
  };

  const handleEscolherPasta = async () => {
    try {
      const h = await escolherPasta();
      setPasta(h.name);
      setKovaaksOcupado(true);
      const r = await sincronizarPasta(h);
      mostrarResultado(r);
      if (r.lidos === 0) {
        // Escolheu outra pasta (às vezes depois de o navegador recusar a de Program Files).
        setDicaPasta(true);
        avisar("erro", "Essa pasta não tem arquivos de stats do KovaaK's. Escolha a pasta FPSAimTrainer\\stats.");
      } else setDicaPasta(false);
    } catch (e) {
      // O Chrome não avisa o site quando recusa uma pasta do sistema: a pessoa vê o alerta dele e fecha o seletor.
      // Por isso, ao cancelar ou dar erro de permissão, abrimos o passo a passo de Program Files.
      setDicaPasta(true);
      if (e instanceof DOMException && (e.name === "SecurityError" || e.name === "NotAllowedError"))
        avisar("erro", "O navegador bloqueou essa pasta. Veja abaixo como liberar a pasta stats.");
      else if (!cancelado(e)) avisar("erro", msgErro(e));
    } finally {
      setKovaaksOcupado(false);
    }
  };

  const handleSincronizar = async () => {
    const h = await pastaLembrada();
    if (!h) return handleEscolherPasta();
    try {
      setKovaaksOcupado(true);
      mostrarResultado(await sincronizarPasta(h));
    } catch (e) {
      avisar("erro", msgErro(e));
    } finally {
      setKovaaksOcupado(false);
    }
  };

  const handleArquivosKovaaks = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      setKovaaksOcupado(true);
      mostrarResultado(await importarArquivos([...files]));
    } catch (e) {
      avisar("erro", msgErro(e));
    } finally {
      setKovaaksOcupado(false);
    }
  };

  /* ─── Aim Lab ─── */

  const rodarAimlab = async (fn: () => Promise<ResultadoAimlab>) => {
    try {
      setAimlabOcupado(true);
      const r = await fn();
      setResultadoAimlab(r);
      avisar(
        "ok",
        `Aim Lab: ${r.novos} run(s) nova(s), ${r.repetidos} já estavam salvas` +
          (r.renomeados ? `, ${r.renomeados} ganharam o nome completo.` : "."),
      );
    } catch (e) {
      if (!cancelado(e)) avisar("erro", msgErro(e));
    } finally {
      setAimlabOcupado(false);
    }
  };

  const handleEscolherPastaAimlab = () =>
    rodarAimlab(async () => {
      const h = await escolherPastaAimlab();
      setPastaAimlab(h.name);
      return sincronizarPastaAimlab(h);
    });

  /** Depois de carregar os nomes da Workshop, relê o Aim Lab para renomear as runs já salvas. */
  const aplicarNomes = async (n: number) => {
    setNomesWorkshop(n);
    const h = await pastaAimlabLembrada();
    if (h) {
      await rodarAimlab(() => sincronizarPastaAimlab(h));
    } else {
      avisar("ok", `${n} nomes completos carregados. Sincronize o Aim Lab para aplicar.`);
    }
  };

  const handleEscolherWorkshop = async () => {
    try {
      setAimlabOcupado(true);
      const n = await escolherPastaWorkshop();
      setAimlabOcupado(false);
      await aplicarNomes(n);
    } catch (e) {
      if (!cancelado(e)) avisar("erro", msgErro(e));
    } finally {
      setAimlabOcupado(false);
    }
  };

  const handleSincronizarAimlab = async () => {
    const h = await pastaAimlabLembrada();
    if (!h) return handleEscolherPastaAimlab();
    return rodarAimlab(() => sincronizarPastaAimlab(h));
  };

  /* ─── Aimbeast ─── */

  const rodarAimbeast = async (fn: () => Promise<ResultadoAimbeast>) => {
    try {
      setAimbeastOcupado(true);
      const r = await fn();
      setResultadoAimbeast(r);
      avisar("ok", `Aimbeast: ${r.novos} run(s) nova(s), ${r.repetidos} já estavam salvas.`);
    } catch (e) {
      if (!cancelado(e)) avisar("erro", msgErro(e));
    } finally {
      setAimbeastOcupado(false);
    }
  };

  const handleEscolherPastaAimbeast = () =>
    rodarAimbeast(async () => {
      const h = await escolherPastaAimbeast();
      setPastaAimbeast(h.name);
      return sincronizarPastaAimbeast(h);
    });

  const handleSincronizarAimbeast = async () => {
    const h = await pastaAimbeastLembrada();
    if (!h) return handleEscolherPastaAimbeast();
    return rodarAimbeast(() => sincronizarPastaAimbeast(h));
  };

  /* ─── Metas e aquecimento ─── */

  const salvarMetas = async () => {
    if (!metas) return;
    await updateRoutineConfig(metas as never);
    avisar("ok", "Metas salvas.");
  };

  const adicionarCenario = async () => {
    try {
      await addWarmupScenario(novoCenario);
      setNovoCenario("");
      recarregar();
    } catch (e) {
      avisar("erro", msgErro(e));
    }
  };

  const arq = estadoArquivo();
  const d = getDados();
  const cartao = "bg-card border border-border p-6 rounded-2xl space-y-4";
  const titulo = "flex items-center gap-2.5 pb-2 border-b border-border";
  const botao =
    "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50";

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <Header title="Dados e ajustes" subtitle="Backup, histórico VALOX, partidas e preferências do ValkAim." />

      <div className="p-6 max-w-4xl space-y-6">
        {aviso && (
          <div
            className={`p-4 rounded-xl border flex items-center gap-3 ${
              aviso.tipo === "ok"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {aviso.tipo === "ok" ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
            <span className="text-sm font-medium">{aviso.texto}</span>
          </div>
        )}

        {/* ── Aparência ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Palette className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-foreground">Aparência</h3>
              <p className="text-xs text-muted-foreground">Modo claro ou escuro e a cor de destaque do site.</p>
            </div>
          </div>
          <EscolhaTema />
        </section>

        {/* ── Instalar como app ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Smartphone className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-foreground">Instalar como app</h3>
              <p className="text-xs text-muted-foreground">Use o ValkAim no celular ou no PC como um app de verdade.</p>
            </div>
          </div>
          <InstalarApp />
        </section>

        {/* ── Sincronizar entre aparelhos ── */}
        <section className={cartao}>
          <div className={titulo}>
            <CloudCog className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-foreground">Sincronizar entre aparelhos</h3>
              <p className="text-xs text-muted-foreground">Os mesmos dados no PC e no celular, com uma frase secreta.</p>
            </div>
          </div>
          <SincronizarAparelhos avisar={avisar} />
        </section>

        {/* ── Notificações ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Bell className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-foreground">Notificações</h3>
              <p className="text-xs text-muted-foreground">
                Escolha o que lembrar, em que horários e em quais dias. Vale só para este aparelho.
              </p>
            </div>
          </div>
          <Notificacoes avisar={avisar} />
        </section>

        {/* ── Seus dados ── */}
        <section className={cartao}>
          <div className={titulo}>
            <HardDrive className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-foreground">Seus dados</h3>
              <p className="text-xs text-muted-foreground">
                Tudo fica neste navegador, neste computador. Ninguém, nem o Valk, recebe nada.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {contar(d).map(([rotulo, n]) => (
              <div key={rotulo} className="bg-secondary/30 border border-border rounded-xl p-2.5">
                <div className="text-lg font-black text-foreground">{n}</div>
                <div className="text-[11px] text-muted-foreground">{rotulo}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
            Se você limpar os dados do navegador ou trocar de PC, o que está aqui some. Baixe um backup de vez em
            quando ou ligue um arquivo para salvar sozinho.
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <FileJson className="w-4 h-4 text-primary" /> Arquivo de backup (.json)
            </h4>
            <p className="text-xs text-muted-foreground">
              Último backup baixado: {dataHora(ultimoBackup())}. O arquivo é JSON aberto: dá pra abrir em qualquer
              editor ou programa.
            </p>
            <div className="flex flex-wrap gap-2">
              <button onClick={baixarBackup} className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}>
                <Download className="w-3.5 h-3.5" /> Baixar backup
              </button>
              <button
                onClick={() => backupInput.current?.click()}
                className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
              >
                <Upload className="w-3.5 h-3.5" /> Carregar backup
              </button>
              <input
                ref={backupInput}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) escolherBackup(f);
                  e.target.value = "";
                }}
              />
            </div>

            {importando && (
              <div className="rounded-xl border border-primary/40 bg-primary/5 p-3 space-y-2">
                <p className="text-xs">
                  O arquivo tem{" "}
                  {contar(importando)
                    .filter(([, n]) => n > 0)
                    .map(([r, n]) => `${n} ${r}`)
                    .join(", ") || "nenhum registro"}
                  . Como carregar?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => confirmarImportacao("juntar")} className={`${botao} bg-primary text-primary-foreground`}>
                    Juntar com o que já tenho
                  </button>
                  <button
                    onClick={() => confirmarImportacao("substituir")}
                    className={`${botao} bg-rose-500/15 text-rose-300 border border-rose-500/30`}
                  >
                    Substituir tudo
                  </button>
                  <button onClick={() => setImportando(null)} className={`${botao} bg-secondary border border-border`}>
                    <X className="w-3.5 h-3.5" /> Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary" /> Salvar sozinho num arquivo
            </h4>
            {suportaArquivoLigado() ? (
              <>
                <p className="text-xs text-muted-foreground">
                  Escolha um arquivo uma vez e o ValkAim grava nele a cada mudança. Se ele ficar numa pasta do Google
                  Drive ou OneDrive, você ganha backup na nuvem de graça.
                </p>
                {arq.nome ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={arq.precisaPermissao ? "text-amber-300" : "text-emerald-400"}>
                      {arq.precisaPermissao
                        ? `Ligado a ${arq.nome}, mas o navegador pediu permissão de novo.`
                        : `Salvando em ${arq.nome} (último: ${dataHora(arq.ultimaGravacao)})`}
                    </span>
                    {arq.precisaPermissao && (
                      <button onClick={reautorizarArquivo} className={`${botao} bg-amber-500/15 text-amber-300 border border-amber-500/30`}>
                        Permitir de novo
                      </button>
                    )}
                    <button onClick={desligarArquivo} className={`${botao} bg-secondary border border-border`}>
                      Desligar
                    </button>
                  </div>
                ) : (
                  <button onClick={handleLigarArquivo} className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}>
                    <Link2 className="w-3.5 h-3.5" /> Escolher arquivo
                  </button>
                )}
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Seu navegador não deixa salvar direto num arquivo (isso funciona no Chrome e no Edge). Use o botão
                "Baixar backup".
              </p>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <Table className="w-4 h-4 text-primary" /> Planilhas (.csv para Excel / Google Sheets)
            </h4>
            <div className="flex flex-wrap gap-2">
              {AREAS_CSV.map((a) => (
                <button
                  key={String(a.chave)}
                  onClick={() => baixarCSV(a.chave)}
                  className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
                >
                  <Download className="w-3 h-3" /> {a.nome}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <button onClick={handleApagarTudo} className={`${botao} text-red-400 hover:bg-red-500/10`}>
              <Trash2 className="w-3.5 h-3.5" /> Apagar todos os dados deste navegador
            </button>
          </div>
        </section>


        {/* ── VALOX / ValoTrack ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Target className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-foreground">Importar histórico do ValoTrack</h3>
              <p className="text-xs text-muted-foreground">Migre seu histórico para o diário VALOX do ValkAim. Os dados são importados neste navegador.</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Selecione o backup JSON exportado do ValoTrack. A importação preserva datas, rotinas, pontuações, energia, anotações e resumo das partidas. Não apaga seus dados atuais.
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => valoxBackupInput.current?.click()} className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}>
              <Upload className="w-3.5 h-3.5" /> Selecionar backup ValoTrack (.json)
            </button>
            <input ref={valoxBackupInput} type="file" accept="application/json,.json" className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void escolherBackupValoTrack(file);
                e.target.value = "";
              }}
            />
          </div>
          {valoxPreview && (
            <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <div className="text-sm font-semibold">Prévia da importação</div>
              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
                <div className="rounded-lg bg-secondary/50 p-2"><div className="text-xl font-bold">{valoxPreview.sessions}</div><div className="text-[11px] text-muted-foreground">sessões</div></div>
                <div className="rounded-lg bg-secondary/50 p-2"><div className="text-xl font-bold">{valoxPreview.exercises}</div><div className="text-[11px] text-muted-foreground">resultados</div></div>
                <div className="col-span-2 rounded-lg bg-secondary/50 p-2 sm:col-span-1"><div className="text-sm font-bold">{valoxPreview.dates.length ? valoxPreview.dates[0] + " a " + valoxPreview.dates[valoxPreview.dates.length - 1] : "—"}</div><div className="text-[11px] text-muted-foreground">período do arquivo</div></div>
              </div>
              <p className="text-xs text-muted-foreground">A ferramenta ignora sessões cujo ID de origem já esteja registrado. Os resultados de exercícios são normalizados para a unidade pontuação; atividades registradas em minutos ou segundos continuam como tempo.</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={confirmarImportacaoValoTrack} className={`${botao} bg-primary text-primary-foreground`}>Importar sem apagar dados</button>
                <button onClick={() => setValoxPreview(null)} className={`${botao} bg-secondary border border-border`}>Cancelar</button>
              </div>
            </div>
          )}
        </section>

        {false && (<>
        {/* ── KovaaK's ── */}
        <section className={cartao}>
          <div className={titulo}>
            <FolderOpen className="w-5 h-5 text-rose-400" />
            <div>
              <h3 className="font-bold text-foreground">Importar do KovaaK's</h3>
              <p className="text-xs text-muted-foreground">
                Lê os arquivos da pasta <code className="text-rose-300">FPSAimTrainer\stats</code> do seu PC. Nada é
                enviado.
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Onde fica: na Steam, clique com o direito em KovaaK's → Gerenciar → Ver arquivos locais → pasta{" "}
            <code>FPSAimTrainer\stats</code>.
          </p>

          {suportaPasta() ? (
            <div className="flex flex-wrap items-center gap-2">
              {pasta ? (
                <>
                  <button
                    onClick={handleSincronizar}
                    disabled={kovaaksOcupado}
                    className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
                  >
                    {kovaaksOcupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Sincronizar agora
                  </button>
                  <span className="text-xs text-muted-foreground">Pasta: {pasta}</span>
                  <button
                    onClick={async () => {
                      await esquecerPasta();
                      setPasta(null);
                    }}
                    className={`${botao} bg-secondary border border-border`}
                  >
                    Trocar pasta
                  </button>
                </>
              ) : (
                <button
                  onClick={handleEscolherPasta}
                  disabled={kovaaksOcupado}
                  className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
                >
                  {kovaaksOcupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderOpen className="w-3.5 h-3.5" />}
                  Escolher a pasta stats
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No Chrome ou Edge dá pra escolher a pasta uma vez e só clicar em sincronizar. Aqui, selecione os arquivos.
            </p>
          )}

          {suportaPasta() && (!pasta || dicaPasta) && <AvisoPastaBloqueada destaque={dicaPasta} />}

          <div>
            <button
              onClick={() => kovaaksInput.current?.click()}
              disabled={kovaaksOcupado}
              className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
            >
              <Upload className="w-3.5 h-3.5" /> Selecionar arquivos .csv
            </button>
            <input
              ref={kovaaksInput}
              type="file"
              multiple
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                handleArquivosKovaaks(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {resultado && (
            <div className="text-xs rounded-xl border border-border bg-secondary/20 p-3 space-y-1">
              <div>
                {resultado.lidos} arquivo(s) lido(s): <strong>{resultado.novos} novo(s)</strong>, {resultado.repetidos} já
                salvos{resultado.atualizados ? `, ${resultado.atualizados} completado(s) com a duração real` : ""},{" "}
                {resultado.invalidos} ignorado(s).
              </div>
              {resultado.recordes.length > 0 && (
                <div className="text-emerald-400">
                  Recordes: {resultado.recordes.slice(0, 8).map((r) => `${r.scenario_name} (${r.score})`).join(", ")}
                  {resultado.recordes.length > 8 ? ` e mais ${resultado.recordes.length - 8}` : ""}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── Aim Lab ── */}
        <section className={cartao}>
          <div className={titulo}>
            <FolderOpen className="w-5 h-5 text-rose-400" />
            <div>
              <h3 className="font-bold text-foreground">Importar do Aim Lab</h3>
              <p className="text-xs text-muted-foreground">
                Lê o banco do jogo (<code className="text-rose-300">Klutch.bytes</code>) no seu PC. Nada é enviado.
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Onde fica: no seletor de pasta, cole <code>%USERPROFILE%\AppData\LocalLow\Statespace</code> na barra de
            endereço, aperte Enter e escolha a pasta <code>aimlab_tb</code>. Sincronize com o Aim Lab fechado para pegar
            as últimas runs.
          </p>

          {suportaPasta() ? (
            <div className="flex flex-wrap items-center gap-2">
              {pastaAimlab ? (
                <>
                  <button
                    onClick={handleSincronizarAimlab}
                    disabled={aimlabOcupado}
                    className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
                  >
                    {aimlabOcupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Sincronizar agora
                  </button>
                  <span className="text-xs text-muted-foreground">Pasta: {pastaAimlab}</span>
                  <button
                    onClick={async () => {
                      await esquecerPastaAimlab();
                      setPastaAimlab(null);
                    }}
                    className={`${botao} bg-secondary border border-border`}
                  >
                    Trocar pasta
                  </button>
                </>
              ) : (
                <button
                  onClick={handleEscolherPastaAimlab}
                  disabled={aimlabOcupado}
                  className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
                >
                  {aimlabOcupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderOpen className="w-3.5 h-3.5" />}
                  Escolher a pasta aimlab_tb
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No Chrome ou Edge dá pra escolher a pasta uma vez e só clicar em sincronizar. Aqui, selecione o arquivo
              Klutch.bytes (fica em aimlab_tb\Users\&lt;número&gt;\LocalDB).
            </p>
          )}

          <div>
            <button
              onClick={() => aimlabInput.current?.click()}
              disabled={aimlabOcupado}
              className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
            >
              <Upload className="w-3.5 h-3.5" /> Selecionar o Klutch.bytes
            </button>
            <input
              ref={aimlabInput}
              type="file"
              accept=".bytes"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) rodarAimlab(() => importarArquivoAimlab(f));
                e.target.value = "";
              }}
            />
          </div>


          <div className="rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">Nomes completos (opcional).</strong> O Aim Lab guarda o nome dos cenários
              da Workshop cortado ("VT Float"). Escolha a pasta{" "}
              <code>steamapps\workshop\content\714010</code> da sua biblioteca Steam para trocar pelo nome inteiro ("VT
              Floatshot VALORANT"). Cenários nativos (Gridshot, Sixshot...) já vêm certos.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {suportaPasta() && (
                <button
                  onClick={handleEscolherWorkshop}
                  disabled={aimlabOcupado}
                  className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
                >
                  <FolderOpen className="w-3.5 h-3.5" /> {nomesWorkshop ? "Trocar a pasta 714010" : "Escolher a pasta 714010"}
                </button>
              )}
              <button
                onClick={() => workshopInput.current?.click()}
                disabled={aimlabOcupado}
                className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
              >
                <Upload className="w-3.5 h-3.5" /> {suportaPasta() ? "Ou enviar a pasta uma vez" : "Selecionar a pasta 714010"}
              </button>
              <input
                ref={(el) => {
                  workshopInput.current = el;
                  if (el) el.setAttribute("webkitdirectory", "");
                }}
                type="file"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = e.target.files ? [...e.target.files] : [];
                  e.target.value = "";
                  if (!files.length) return;
                  try {
                    const n = await importarWorkshopArquivos(files);
                    if (!n) return avisar("erro", "Não achei cenários nessa pasta. Escolha a 714010.");
                    await aplicarNomes(n);
                  } catch (err) {
                    avisar("erro", msgErro(err));
                  }
                }}
              />
              {nomesWorkshop > 0 && (
                <>
                  <span className="text-xs text-emerald-400">{nomesWorkshop} nomes conhecidos</span>
                  <button
                    onClick={async () => {
                      await esquecerPastaWorkshop();
                      setNomesWorkshop(0);
                    }}
                    className="text-xs text-muted-foreground underline"
                  >
                    esquecer
                  </button>
                </>
              )}
            </div>
          </div>

          {resultadoAimlab && (
            <div className="text-xs rounded-xl border border-border bg-secondary/20 p-3 space-y-1">
              <div>
                {resultadoAimlab.lidos} run(s) no banco: <strong>{resultadoAimlab.novos} nova(s)</strong>,{" "}
                {resultadoAimlab.repetidos} já salvas
                {resultadoAimlab.renomeados ? `, ${resultadoAimlab.renomeados} renomeada(s)` : ""}.
              </div>
              {resultadoAimlab.recordes.length > 0 && (
                <div className="text-emerald-400">
                  Recordes: {resultadoAimlab.recordes.slice(0, 8).map((r) => `${r.task_name} (${r.score})`).join(", ")}
                  {resultadoAimlab.recordes.length > 8 ? ` e mais ${resultadoAimlab.recordes.length - 8}` : ""}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── Aimbeast ── */}
        <section className={cartao}>
          <div className={titulo}>
            <FolderOpen className="w-5 h-5 text-rose-400" />
            <div>
              <h3 className="font-bold text-foreground">Importar do Aimbeast</h3>
              <p className="text-xs text-muted-foreground">
                Lê as estatísticas e o tempo de treino da pasta <code className="text-rose-300">Aimbeast\Trainer</code>. Nada
                é enviado.
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Onde fica: na Steam, clique com o direito em Aimbeast → Gerenciar → Ver arquivos locais → pasta{" "}
            <code>Aimbeast\Trainer</code>. Entram as runs de Normal, Ranked e Custom, com score, precisão e o tempo jogado
            em cada dia.
          </p>

          {suportaPasta() && (
            <div className="flex flex-wrap items-center gap-2">
              {pastaAimbeast ? (
                <>
                  <button
                    onClick={handleSincronizarAimbeast}
                    disabled={aimbeastOcupado}
                    className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
                  >
                    {aimbeastOcupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Sincronizar agora
                  </button>
                  <span className="text-xs text-muted-foreground">Pasta: {pastaAimbeast}</span>
                  <button
                    onClick={async () => {
                      await esquecerPastaAimbeast();
                      setPastaAimbeast(null);
                    }}
                    className={`${botao} bg-secondary border border-border`}
                  >
                    Trocar pasta
                  </button>
                </>
              ) : (
                <button
                  onClick={handleEscolherPastaAimbeast}
                  disabled={aimbeastOcupado}
                  className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}
                >
                  {aimbeastOcupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderOpen className="w-3.5 h-3.5" />}
                  Escolher a pasta Trainer
                </button>
              )}
            </div>
          )}

          <div>
            <button
              onClick={() => aimbeastInput.current?.click()}
              disabled={aimbeastOcupado}
              className={`${botao} bg-secondary hover:bg-secondary/80 border border-border`}
            >
              <Upload className="w-3.5 h-3.5" /> {suportaPasta() ? "Ou enviar a pasta Trainer uma vez" : "Selecionar a pasta Trainer"}
            </button>
            <input
              ref={(el) => {
                aimbeastInput.current = el;
                if (el) el.setAttribute("webkitdirectory", "");
              }}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = e.target.files ? [...e.target.files] : [];
                if (files.length) rodarAimbeast(() => importarArquivosAimbeast(files));
                e.target.value = "";
              }}
            />
          </div>

          {resultadoAimbeast && (
            <div className="text-xs rounded-xl border border-border bg-secondary/20 p-3 space-y-1">
              <div>
                {resultadoAimbeast.lidos} run(s) nos arquivos: <strong>{resultadoAimbeast.novos} nova(s)</strong>,{" "}
                {resultadoAimbeast.repetidos} já salvas.
              </div>
              {resultadoAimbeast.recordes.length > 0 && (
                <div className="text-emerald-400">
                  Recordes: {resultadoAimbeast.recordes.slice(0, 8).map((r) => `${r.scenario_name} (${r.score})`).join(", ")}
                  {resultadoAimbeast.recordes.length > 8 ? ` e mais ${resultadoAimbeast.recordes.length - 8}` : ""}
                </div>
              )}
            </div>
          )}
        </section>

        </>)}

        {/* ── Valorant (HenrikDev) ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Swords className="w-5 h-5 text-rose-400" />
            <div>
              <h3 className="font-bold text-foreground">Partidas do Valorant (HenrikDev)</h3>
              <p className="text-xs text-muted-foreground">
                Opcional: com a sua própria chave da HenrikDev, o ValkAim puxa seus Deathmatches e Competitivos para Partidas.
              </p>
            </div>
          </div>
          <ValorantHenrik avisar={avisar} />
        </section>

        {/* ── Sincronização automática ── */}
        {suportaPasta() && (
          <section className={cartao}>
            <div className={titulo}>
              <RefreshCw className="w-5 h-5 text-rose-400" />
              <div>
                <h3 className="font-bold text-foreground">Sincronização automática</h3>
                <p className="text-xs text-muted-foreground">
                  Com as pastas escolhidas, o ValkAim lê de novo o KovaaK's, o Aim Lab e o Aimbeast sempre que você abre o site ou
                  volta para a aba.
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Para não precisar clicar: na primeira vez que o navegador perguntar se libera a pasta, escolha{" "}
              <strong>"Permitir em todas as visitas"</strong>. Se ele só oferecer "Permitir desta vez", a sincronização
              automática fica parada até você clicar em "Sincronizar agora".
            </p>
            <p className="text-xs text-muted-foreground">
              Última automática:{" "}
              {(() => {
                const u = ultimaAutoSync();
                if (!u) return "ainda não rodou";
                const partes = [
                  u.kovaaks !== null ? `KovaaK's +${u.kovaaks}` : null,
                  u.aimlab !== null ? `Aim Lab +${u.aimlab}` : null,
                  u.aimbeast != null ? `Aimbeast +${u.aimbeast}` : null,
                  u.valorant != null ? `Partidas +${u.valorant}` : null,
                ].filter(Boolean);
                return `${dataHora(u.quando)} (${partes.join(", ")})`;
              })()}
            </p>
          </section>
        )}

        {/* ── Perfil e metas ── */}
        {metas && (
          <section className={cartao}>
            <div className={titulo}>
              <User className="w-5 h-5 text-primary" />
              <div>
                <h3 className="font-bold text-foreground">Perfil e metas diárias</h3>
                <p className="text-xs text-muted-foreground">Usados no placar de disciplina e no seu nível</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 text-xs font-semibold">
                <span>Nome no painel</span>
                <input
                  placeholder="Seu nome ou nick"
                  value={metas.rpg_player_name}
                  onChange={(e) => setMetas({ ...metas, rpg_player_name: e.target.value })}
                  className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Objetivo</span>
                <input
                  placeholder="Ex.: chegar ao Imortal"
                  value={metas.rpg_hunter_title}
                  onChange={(e) => setMetas({ ...metas, rpg_hunter_title: e.target.value })}
                  className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Contar XP a partir de</span>
                <input
                  type="date"
                  value={metas.system_start_date}
                  onChange={(e) => setMetas({ ...metas, system_start_date: e.target.value })}
                  className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CAMPOS_METAS.filter((c) => c.chave !== "target_cardio_minutes" || metas.treino_fisico_ativo !== false).map((c) => (
                <label key={c.chave} className="space-y-1 bg-secondary/30 p-3 rounded-xl border border-border text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-primary" /> {c.rotulo}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={c.passo}
                    value={metas[c.chave] as number}
                    onChange={(e) => setMetas({ ...metas, [c.chave]: Math.max(0, parseInt(e.target.value) || 0) })}
                    className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm font-bold"
                  />
                  <span className="block text-[11px] font-normal text-muted-foreground">{c.dica}</span>
                </label>
              ))}
            </div>
            <label className="flex items-start gap-2.5 bg-secondary/30 p-3 rounded-xl border border-border text-xs cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={metas.the_range_ativo !== false}
                onChange={(e) => setMetas({ ...metas, the_range_ativo: e.target.checked })}
              />
              <span>
                <span className="font-semibold">Faço o The Range antes das partidas</span>
                <span className="block text-muted-foreground mt-0.5">
                  Bot drills, strafe shooting e recoil control no Valorant. Desmarcado, ele some do painel e não conta na
                  disciplina.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 bg-secondary/30 p-3 rounded-xl border border-border text-xs cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={metas.treino_fisico_ativo !== false}
                onChange={(e) => setMetas({ ...metas, treino_fisico_ativo: e.target.checked })}
              />
              <span>
                <span className="font-semibold">Acompanho meus treinos físicos</span>
                <span className="block text-muted-foreground mt-0.5">
                  Cardio todo dia e musculação de segunda a sexta. Desmarcado, o Condicionamento Físico some do painel e não
                  conta na disciplina nem no XP. O que você já registrou continua salvo.
                </span>
              </span>
            </label>
            <button onClick={salvarMetas} className={`${botao} bg-primary text-primary-foreground hover:bg-primary/90`}>
              <Save className="w-3.5 h-3.5" /> Salvar metas
            </button>
          </section>
        )}

        {false && (<>
        {/* ── Aquecimento ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Target className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="font-bold text-foreground">Cenários do aquecimento</h3>
              <p className="text-xs text-muted-foreground">
                O aquecimento conta como feito quando todos estes cenários aparecem no KovaaK's ou no Aim Lab do dia
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {cenarios.map((c) => (
              <span key={c.id} className="flex items-center gap-1.5 text-xs bg-secondary/40 border border-border rounded-lg pl-2.5 pr-1 py-1">
                {c.scenario_name}
                <button
                  onClick={async () => {
                    await removeWarmupScenario(c.id);
                    recarregar();
                  }}
                  className="p-0.5 rounded hover:bg-rose-500/20 text-muted-foreground hover:text-rose-400"
                  title="Remover"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={novoCenario}
              onChange={(e) => setNovoCenario(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && adicionarCenario()}
              placeholder="Nome do cenário, ex.: VT PasuTS Intermediate"
              className="flex-1 min-w-[220px] bg-card border border-border rounded-lg px-3 py-2 text-sm"
            />
            <button onClick={adicionarCenario} className={`${botao} bg-secondary border border-border`}>
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </button>
            <button
              onClick={async () => {
                await resetWarmupScenarios();
                recarregar();
              }}
              className={`${botao} bg-secondary border border-border`}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Voltar ao RAMP padrão
            </button>
          </div>
        </section>

        </>)}

        {/* ── Privacidade ── */}
        <section className={cartao}>
          <div className={titulo}>
            <Shield className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-foreground">Privacidade</h3>
          </div>
          <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
            <li>O ValkAim é um site estático: não tem login nem banco de dados com os seus dados legíveis.</li>
            <li>Seus dados ficam no armazenamento deste navegador e nos arquivos que você baixar.</li>
            <li>
              Se você ligar a sincronização entre aparelhos, vai para a nuvem só uma cópia criptografada no seu navegador
              com a sua frase. Sem a frase, ninguém consegue ler.
            </li>
            <li>Os arquivos do KovaaK's, do Aim Lab e do Aimbeast são lidos no seu PC e nunca são enviados.</li>
            <li>
              O código é aberto
              {REPO_URL ? (
                <>
                  {" "}
                  e está em{" "}
                  <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    {REPO_URL.replace("https://", "")}
                  </a>
                </>
              ) : null}
              . O formato do arquivo de dados está documentado lá.
            </li>
            <li>ValkAim não é endossado pela Riot Games e não reflete as opiniões da Riot Games.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
