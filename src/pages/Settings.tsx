import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  HardDrive,
  Link2,
  Palette,
  Smartphone,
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
import {
  getRoutineConfig,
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
  const [importando, setImportando] = useState<ValkData | null>(null);
  const backupInput = useRef<HTMLInputElement>(null);
  const valoxBackupInput = useRef<HTMLInputElement>(null);
  const [valoxPreview, setValoxPreview] = useState<{ text: string; sessions: number; exercises: number; dates: string[] } | null>(null);

  const recarregar = async () => {
    setMetas((await getRoutineConfig()) as unknown as Metas);
  };

  useEffect(() => { void recarregar();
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

  /* ─── Metas e aquecimento ─── */

  const salvarMetas = async () => {
    if (!metas) return;
    await updateRoutineConfig(metas as never);
    avisar("ok", "Metas salvas.");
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
            <li>O ValkAim não lê dados do VALOX automaticamente; você pode registrar as pontuações no módulo VALOX ou importar o backup do ValoTrack.</li>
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
