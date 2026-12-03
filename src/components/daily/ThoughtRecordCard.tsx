import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brain, Loader2, Pencil, Trash2, X, Save, ArrowRight } from "lucide-react";
import {
  getThoughtRecords,
  createThoughtRecord,
  updateThoughtRecord,
  deleteThoughtRecord,
  type ThoughtRecord,
} from "@/api/client";
import PrintField from "@/components/common/PrintField";

interface ThoughtRecordCardProps {
  /** Data selecionada no Dashboard (YYYY-MM-DD); vira a data padrão de um registro novo. */
  defaultDate: string;
}

const EMPTY = {
  negative: "",
  evidenceText: "",
  evidenceImage: null as string | null,
  useful: "",
};

function formatDateBR(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

const textareaClass =
  "w-full bg-secondary/40 text-foreground border border-border rounded-xl p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[80px] resize-y";

/**
 * Diário de Mentalidade em 3 colunas:
 * pensamento negativo → prova (texto ou print) → pensamento útil.
 * Mostra os últimos 5 registros e aceita lançar dias anteriores.
 */
export default function ThoughtRecordCard({ defaultDate }: ThoughtRecordCardProps) {
  const [records, setRecords] = useState<ThoughtRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [date, setDate] = useState(defaultDate);
  const [form, setForm] = useState(EMPTY);

  // Acompanha a data navegada no Dashboard enquanto não está editando nada
  useEffect(() => {
    if (editingId === null) setDate(defaultDate);
  }, [defaultDate, editingId]);

  const load = async () => {
    try {
      setRecords(await getThoughtRecords(5));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY);
    setDate(defaultDate);
    setError(null);
  };

  const startEdit = (r: ThoughtRecord) => {
    setEditingId(r.id);
    setDate(r.date);
    setForm({
      negative: r.negative_thought,
      evidenceText: r.evidence_text ?? "",
      evidenceImage: r.evidence_image_url,
      useful: r.useful_thought,
    });
    setError(null);
  };

  const handleSave = async () => {
    if (!form.negative.trim() || !form.useful.trim()) {
      setError("Preencha o pensamento negativo e o pensamento útil.");
      return;
    }
    if (!form.evidenceText.trim() && !form.evidenceImage) {
      setError("Coloque a prova: um texto ou um print.");
      return;
    }
    if (!date) {
      setError("Escolha a data do registro.");
      return;
    }
    const payload = {
      date,
      negative_thought: form.negative.trim(),
      evidence_text: form.evidenceText.trim() || null,
      evidence_image_url: form.evidenceImage,
      useful_thought: form.useful.trim(),
    };
    try {
      setSaving(true);
      setError(null);
      if (editingId !== null) await updateThoughtRecord(editingId, payload);
      else await createThoughtRecord(payload);
      resetForm();
      await load();
    } catch (err) {
      console.error(err);
      setError("Não foi possível salvar o registro.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Apagar este registro?")) return;
    try {
      await deleteThoughtRecord(id);
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section className="bg-card border border-border p-5 rounded-2xl space-y-4">
      <div className="flex flex-wrap justify-between items-start sm:items-center gap-2">
        <div>
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Brain className="w-5 h-5 text-sky-400" /> Diário de Mentalidade
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pensamento negativo → prova → pensamento útil
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          {editingId !== null ? "Editando registro de" : "Data"}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-secondary/40 text-foreground border border-border rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </label>
      </div>

      {/* Formulário: as 3 colunas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1">
          <span className="text-xs font-bold text-rose-400 uppercase">1. Pensamento negativo</span>
          <textarea
            value={form.negative}
            onChange={(e) => setForm({ ...form, negative: e.target.value })}
            placeholder='Ex.: "eu sou um peso pro meu time"'
            className={textareaClass}
          />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold text-amber-400 uppercase">2. Prova</span>
          <textarea
            value={form.evidenceText}
            onChange={(e) => setForm({ ...form, evidenceText: e.target.value })}
            placeholder="O que os números dizem? (texto, ou só o print abaixo)"
            className={`${textareaClass} min-h-[56px]`}
          />
          <PrintField
            label="Print (opcional)"
            hint="Tracker, estatística, placar…"
            value={form.evidenceImage}
            onChange={(url) => setForm({ ...form, evidenceImage: url })}
          />
        </div>
        <div className="space-y-1">
          <span className="text-xs font-bold text-emerald-400 uppercase">3. Pensamento útil</span>
          <textarea
            value={form.useful}
            onChange={(e) => setForm({ ...form, useful: e.target.value })}
            placeholder='Ex.: "meu ACS está na média; foco em trocar bem a próxima"'
            className={textareaClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {error && <span className="text-[11px] text-red-400 mr-auto">{error}</span>}
        {editingId !== null && (
          <button
            type="button"
            onClick={resetForm}
            className="px-3 py-1.5 bg-secondary hover:bg-secondary/80 border border-border text-foreground text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" /> Cancelar
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {editingId !== null ? "Salvar alterações" : "Registrar"}
        </button>
      </div>

      {/* Últimos 5 registros */}
      <div className="space-y-2 pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-muted-foreground uppercase">Últimos registros</span>
          <Link to="/history?aba=mentalidade" className="text-xs font-semibold text-sky-300 hover:underline">
            Ver todos →
          </Link>
        </div>
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        ) : records.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum registro ainda.</p>
        ) : (
          records.map((r) => (
            <div
              key={r.id}
              className={`p-3 rounded-xl border bg-secondary/20 ${
                editingId === r.id ? "border-sky-500/60" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-muted-foreground">{formatDateBR(r.date)}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(r)}
                    className="p-1.5 text-muted-foreground hover:text-sky-300 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="p-1.5 text-muted-foreground hover:text-rose-400 rounded-lg transition-colors"
                    title="Apagar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2 items-start text-xs">
                <p className="text-rose-300 whitespace-pre-wrap break-words">{r.negative_thought}</p>
                <ArrowRight className="hidden md:block w-3.5 h-3.5 mt-0.5 text-muted-foreground" />
                <div className="space-y-1.5">
                  {r.evidence_text && (
                    <p className="text-amber-200 whitespace-pre-wrap break-words">{r.evidence_text}</p>
                  )}
                  {r.evidence_image_url && (
                    <a href={r.evidence_image_url} target="_blank" rel="noreferrer">
                      <img
                        src={r.evidence_image_url}
                        alt="Prova"
                        className="max-h-28 rounded-lg border border-border object-cover hover:opacity-90"
                      />
                    </a>
                  )}
                </div>
                <ArrowRight className="hidden md:block w-3.5 h-3.5 mt-0.5 text-muted-foreground" />
                <p className="text-emerald-300 whitespace-pre-wrap break-words">{r.useful_thought}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
