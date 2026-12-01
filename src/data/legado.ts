/**
 * Importa o banco da versão antiga do ValkAim, a que rodava num servidor (`valkaim.db`, SQLite).
 * Tudo é lido no navegador com o sql.js; o arquivo não sai do computador.
 *
 * O que entra: diário (sono, água, cardio, musculação, VOD...), treinos de força com os
 * exercícios, diário de mentalidade, teste de reação, partidas, aquecimento e metas. As runs de
 * mira do banco antigo são opcionais, porque o KovaaK's e o Aim Lab já importam direto do jogo.
 * Tokens e chaves de API que o banco antigo guardava (Telegram, HenrikDev) são ignorados.
 *
 * Os prints do diário de mentalidade ficavam numa pasta do servidor (`vod_screenshots`). Se a
 * pessoa escolher essa pasta junto, os prints viram imagens embutidas no backup.
 */

import {
  alterar,
  diaPadrao,
  gravarAgora,
  metasPadrao,
  novoId,
  type DiaRegistro,
  type ExercicioForca,
  type Metas,
  type Partida,
  type RegistroMentalidade,
  type SessaoReacao,
  type TreinoForca,
} from "./store";

type Linha = Record<string, unknown>;

export interface DadosLegado {
  diario: DiaRegistro[];
  treino_forca: TreinoForca[];
  mentalidade: RegistroMentalidade[];
  reacao: SessaoReacao[];
  partidas: Partida[];
  aquecimento: string[];
  metas: Partial<Metas> | null;
  kovaaks: { date: string; scenario_name: string; score: number; play_time_minutes: number }[];
  aimlab: { date: string; task_name: string; score: number; accuracy: number | null; play_time_minutes: number; task_id: number | null }[];
  /** Prints do diário de mentalidade que não foram encontrados na pasta escolhida. */
  printsFaltando: number;
}

export interface OpcoesLegado {
  incluirMira: boolean;
}

export interface ResultadoLegado {
  dias: number;
  diasCompletados: number;
  treinos: number;
  mentalidade: number;
  reacao: number;
  partidas: number;
  aquecimento: number;
  mira: number;
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const txt = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
const bool = (v: unknown): boolean => v === 1 || v === true || v === "1" || v === "true";
/** Datas do SQLAlchemy vêm como "2026-09-02 14:03:11.123456" (UTC, sem fuso). */
const iso = (v: unknown): string => {
  const s = txt(v);
  if (!s) return new Date().toISOString();
  const d = new Date(s.includes("T") ? s : `${s.replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

async function imagemEmbutida(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Imagem inválida"));
      i.src = url;
    });
    const escala = Math.min(1, 1000 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Lê o valkaim.db e devolve tudo já no formato do site, sem gravar nada ainda. */
export async function lerBancoLegado(bytes: Uint8Array, prints: File[] = []): Promise<DadosLegado> {
  const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
    import("sql.js"),
    import("sql.js/dist/sql-wasm.wasm?url"),
  ]);
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  let db;
  try {
    db = new SQL.Database(bytes);
    db.exec("SELECT 1 FROM sqlite_master LIMIT 1");
  } catch {
    throw new Error("Esse arquivo não é um banco SQLite. Escolha o valkaim.db do ValkAim antigo.");
  }

  try {
    const tabelas = new Set(
      (db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0]?.values ?? []).map((r) => String(r[0])),
    );
    if (!tabelas.has("daily_routines")) {
      throw new Error("Esse banco não tem as tabelas do ValkAim antigo (falta daily_routines).");
    }
    const ler = (sql: string): Linha[] => {
      const r = db!.exec(sql)[0];
      if (!r) return [];
      return r.values.map((v) => Object.fromEntries(r.columns.map((c, i) => [c, v[i]])));
    };
    const tem = (t: string) => tabelas.has(t);

    const diario: DiaRegistro[] = ler("SELECT * FROM daily_routines ORDER BY date").map((r) => ({
      ...diaPadrao(String(r.date)),
      warmup_done: bool(r.warmup_done),
      stretching_done: bool(r.stretching_done),
      water_ml: num(r.water_ml) ?? 0,
      sleep_hours: num(r.sleep_hours),
      energy_level: num(r.energy_level),
      cardio_done: bool(r.cardio_done),
      cardio_minutes: num(r.cardio_minutes) ?? 0,
      cardio_type: txt(r.cardio_type) ?? "Esteira",
      workout_done: bool(r.workout_done),
      workout_notes: txt(r.workout_notes),
      aimlab_time_minutes: num(r.aimlab_time_minutes) ?? 0,
      aimbeast_time_minutes: num(r.aimbeast_time_minutes) ?? 0,
      the_range_done: bool(r.the_range_done),
      vod_review_minutes: num(r.vod_review_minutes) ?? 0,
      vod_notes: txt(r.vod_notes),
      wasted_time_minutes: num(r.wasted_time_minutes) ?? 0,
      wasted_time_notes: txt(r.wasted_time_notes),
    }));

    const exercicios = new Map<number, ExercicioForca[]>();
    if (tem("strength_workout_exercises")) {
      for (const e of ler("SELECT * FROM strength_workout_exercises ORDER BY workout_id, order_index")) {
        const lista = exercicios.get(Number(e.workout_id)) ?? [];
        lista.push({
          exercise_name: String(e.exercise_name ?? ""),
          order_index: num(e.order_index) ?? lista.length + 1,
          set1_weight_kg: num(e.set1_weight_kg),
          set1_reps: num(e.set1_reps),
          set1_rpe: num(e.set1_rpe),
          set2_weight_kg: num(e.set2_weight_kg),
          set2_reps: num(e.set2_reps),
          set2_rpe: num(e.set2_rpe),
          target_next_session: txt(e.target_next_session),
          notes: txt(e.notes),
        });
        exercicios.set(Number(e.workout_id), lista);
      }
    }
    const treino_forca: TreinoForca[] = tem("strength_workouts")
      ? ler("SELECT * FROM strength_workouts ORDER BY date").map((w) => ({
          id: 0,
          date: String(w.date),
          workout_type: String(w.workout_type ?? ""),
          notes: txt(w.notes),
          exercises: exercicios.get(Number(w.id)) ?? [],
          created_at: iso(w.created_at),
          updated_at: iso(w.updated_at),
        }))
      : [];

    // Prints: a URL antiga termina no nome do arquivo (/api/vods/media/screenshots/<arquivo>)
    const porNome = new Map(prints.map((f) => [f.name, f]));
    let printsFaltando = 0;
    const mentalidade: RegistroMentalidade[] = [];
    if (tem("thought_records")) {
      for (const t of ler("SELECT * FROM thought_records ORDER BY date, id")) {
        let imagem: string | null = null;
        const url = txt(t.evidence_image_url);
        if (url) {
          if (url.startsWith("data:")) imagem = url;
          else {
            const f = porNome.get(url.split(/[/\\]/).pop() ?? "");
            if (f) {
              try {
                imagem = await imagemEmbutida(f);
              } catch {
                printsFaltando++;
              }
            } else printsFaltando++;
          }
        }
        mentalidade.push({
          id: 0,
          date: String(t.date),
          negative_thought: String(t.negative_thought ?? ""),
          evidence_text: txt(t.evidence_text),
          evidence_image_url: imagem,
          useful_thought: String(t.useful_thought ?? ""),
          created_at: iso(t.created_at),
          updated_at: iso(t.updated_at),
        });
      }
    }

    const reacao: SessaoReacao[] = tem("reaction_test_sessions")
      ? ler("SELECT * FROM reaction_test_sessions ORDER BY date, id").map((s) => {
          let tentativas: number[] = [];
          try {
            const v = typeof s.attempts_ms === "string" ? JSON.parse(s.attempts_ms) : s.attempts_ms;
            if (Array.isArray(v)) tentativas = v.map(Number).filter(Number.isFinite);
          } catch {
            /* lista inválida: fica vazia */
          }
          return {
            id: 0,
            date: String(s.date),
            attempts_ms: tentativas,
            avg_ms: num(s.avg_ms) ?? 0,
            best_ms: num(s.best_ms) ?? 0,
            false_starts: num(s.false_starts) ?? 0,
            created_at: iso(s.created_at),
          };
        })
      : [];

    const partidas: Partida[] = tem("valorant_match_records")
      ? ler("SELECT * FROM valorant_match_records ORDER BY date, id").map((p) => {
          const pt: Partida = { id: 0, date: String(p.date), match_type: String(p.match_type ?? "DM") };
          if (txt(p.map)) pt.map = String(p.map);
          if (txt(p.kda)) pt.kda = String(p.kda);
          if (num(p.hs_percent) !== null) pt.hs_percent = num(p.hs_percent)!;
          if (txt(p.agent)) pt.agent = String(p.agent);
          if (txt(p.score)) pt.score = String(p.score);
          return pt;
        })
      : [];

    const aquecimento = tem("warmup_scenarios")
      ? ler("SELECT scenario_name FROM warmup_scenarios ORDER BY id").map((w) => String(w.scenario_name))
      : [];

    let metas: Partial<Metas> | null = null;
    if (tem("routine_configs")) {
      // Só as metas e o perfil. Token do Telegram e chave da HenrikDev ficam de fora.
      const permitidas = ["target_water_ml", "target_aim_minutes", "target_dms", "target_comp_matches", "target_vod_minutes", "target_cardio_minutes", "system_start_date", "rpg_player_name", "rpg_hunter_title"];
      const existentes = new Set(ler("PRAGMA table_info(routine_configs)").map((c) => String(c.name)));
      const colunas = permitidas.filter((c) => existentes.has(c));
      const c = colunas.length ? ler(`SELECT ${colunas.join(", ")} FROM routine_configs ORDER BY id DESC LIMIT 1`)[0] : undefined;
      if (c) {
        metas = {};
        for (const k of ["target_water_ml", "target_aim_minutes", "target_dms", "target_comp_matches", "target_vod_minutes", "target_cardio_minutes"] as const) {
          const v = num(c[k]);
          if (v !== null) metas[k] = v;
        }
        if (txt(c.system_start_date)) metas.system_start_date = String(c.system_start_date);
        if (txt(c.rpg_player_name)) metas.rpg_player_name = String(c.rpg_player_name);
        if (txt(c.rpg_hunter_title)) metas.rpg_hunter_title = String(c.rpg_hunter_title);
      }
    }

    const kovaaks = tem("kovaaks_sessions")
      ? ler("SELECT date, scenario_name, score, play_time_minutes FROM kovaaks_sessions").map((k) => ({
          date: String(k.date),
          scenario_name: String(k.scenario_name),
          score: num(k.score) ?? 0,
          play_time_minutes: num(k.play_time_minutes) ?? 1,
        }))
      : [];
    const aimlab = tem("aimlab_sessions")
      ? ler("SELECT task_id, date, task_name, score, accuracy, play_time_minutes FROM aimlab_sessions").map((a) => ({
          date: String(a.date),
          task_name: String(a.task_name),
          score: num(a.score) ?? 0,
          accuracy: num(a.accuracy),
          play_time_minutes: num(a.play_time_minutes) ?? 1,
          task_id: num(a.task_id),
        }))
      : [];

    return { diario, treino_forca, mentalidade, reacao, partidas, aquecimento, metas, kovaaks, aimlab, printsFaltando };
  } finally {
    db.close();
  }
}

/** Campo do diário "vazio" no site: pode ser preenchido com o valor do banco antigo. */
function vazio(v: unknown): boolean {
  return v === null || v === undefined || v === "" || v === 0 || v === false;
}

/**
 * Junta o que veio do banco antigo com o que já está no site, sem apagar nada.
 * Dias que já existem no site só ganham os campos que estavam vazios lá.
 */
export async function importarLegado(l: DadosLegado, op: OpcoesLegado): Promise<ResultadoLegado> {
  const r = alterar((d) => {
    const res: ResultadoLegado = { dias: 0, diasCompletados: 0, treinos: 0, mentalidade: 0, reacao: 0, partidas: 0, aquecimento: 0, mira: 0 };

    const porData = new Map(d.diario.map((x) => [x.date, x]));
    for (const dia of l.diario) {
      const atual = porData.get(dia.date);
      if (!atual) {
        d.diario.push(dia);
        porData.set(dia.date, dia);
        res.dias++;
        continue;
      }
      let mudou = false;
      const tinhaCardio = atual.cardio_done;
      for (const k of Object.keys(dia) as (keyof DiaRegistro)[]) {
        // "Esteira" é o padrão do tipo de cardio: troca pelo do banco antigo se o site não tinha cardio no dia
        if (k === "cardio_type" && !tinhaCardio && dia.cardio_done) {
          if (atual.cardio_type !== dia.cardio_type) {
            atual.cardio_type = dia.cardio_type;
            mudou = true;
          }
          continue;
        }
        if (k === "date" || vazio(dia[k]) || !vazio(atual[k])) continue;
        (atual as unknown as Record<string, unknown>)[k] = dia[k];
        mudou = true;
      }
      if (mudou) res.diasCompletados++;
    }

    const datasTreino = new Set(d.treino_forca.map((t) => t.date));
    for (const t of l.treino_forca) {
      if (datasTreino.has(t.date)) continue;
      datasTreino.add(t.date);
      d.treino_forca.push({ ...t, id: novoId() });
      res.treinos++;
    }

    const chavesMent = new Set(d.mentalidade.map((x) => `${x.date}|${x.negative_thought}`));
    for (const m of l.mentalidade) {
      const k = `${m.date}|${m.negative_thought}`;
      if (chavesMent.has(k)) continue;
      chavesMent.add(k);
      d.mentalidade.push({ ...m, id: novoId() });
      res.mentalidade++;
    }

    const chavesReacao = new Set(d.reacao.map((x) => `${x.date}|${x.attempts_ms.join(",")}`));
    for (const s of l.reacao) {
      const k = `${s.date}|${s.attempts_ms.join(",")}`;
      if (chavesReacao.has(k)) continue;
      chavesReacao.add(k);
      d.reacao.push({ ...s, id: novoId() });
      res.reacao++;
    }

    // Partida igual (mesmo dia, tipo, mapa, KDA e placar) já lançada no site não entra de novo
    const chavePartida = (p: Partida) => [p.date, p.match_type, p.map ?? "", p.kda ?? "", p.score ?? "", p.agent ?? ""].join("|");
    const contagem = new Map<string, number>();
    for (const p of d.partidas) contagem.set(chavePartida(p), (contagem.get(chavePartida(p)) ?? 0) + 1);
    for (const p of l.partidas) {
      const k = chavePartida(p);
      const n = contagem.get(k) ?? 0;
      if (n > 0) {
        contagem.set(k, n - 1);
        continue;
      }
      d.partidas.push({ ...p, id: novoId() });
      res.partidas++;
    }

    const aq = new Set(d.aquecimento.map((a) => a.scenario_name.toLowerCase()));
    for (const nome of l.aquecimento) {
      if (aq.has(nome.toLowerCase())) continue;
      aq.add(nome.toLowerCase());
      d.aquecimento.push({ id: novoId(), scenario_name: nome });
      res.aquecimento++;
    }

    if (l.metas) {
      const padrao = metasPadrao();
      for (const [k, v] of Object.entries(l.metas) as [keyof Metas, Metas[keyof Metas]][]) {
        if (k === "system_start_date") {
          // O XP conta a partir da data mais antiga
          if (typeof v === "string" && v < d.metas.system_start_date) d.metas.system_start_date = v;
        } else if (d.metas[k] === padrao[k]) {
          (d.metas as unknown as Record<string, unknown>)[k] = v;
        }
      }
    }

    if (op.incluirMira) {
      const kk = new Set(d.kovaaks.map((k) => `${k.scenario_name}|${k.date}|${k.score}`));
      for (const k of l.kovaaks) {
        const c = `${k.scenario_name}|${k.date}|${k.score}`;
        if (kk.has(c) || !(k.score > 0)) continue;
        kk.add(c);
        d.kovaaks.push({ id: novoId(), ...k });
        res.mira++;
      }
      const ak = new Set(d.aimlab.map((a) => (a.task_id != null ? `id:${a.task_id}` : `${a.task_name}|${a.date}|${a.score}`)));
      for (const a of l.aimlab) {
        const c = a.task_id != null ? `id:${a.task_id}` : `${a.task_name}|${a.date}|${a.score}`;
        if (ak.has(c) || ak.has(`${a.task_name}|${a.date}|${a.score}`)) continue;
        ak.add(c);
        d.aimlab.push({ id: novoId(), ...a });
        res.mira++;
      }
    }
    return res;
  });
  await gravarAgora();
  return r;
}
