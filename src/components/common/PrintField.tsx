import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Clipboard } from "lucide-react";

function imageFromClipboard(e: React.ClipboardEvent): File | null {
  const items = e.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.startsWith("image/")) return items[i].getAsFile();
  }
  return null;
}

/**
 * Reduz o print para no máximo 1000 px e converte em JPEG embutido (data URL),
 * para ele ficar dentro do arquivo de backup sem ocupar muito espaço.
 */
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

interface PrintFieldProps {
  label: string;
  hint?: string;
  value: string | null;
  onChange: (url: string | null) => void;
}

/** Campo de print: escolher um arquivo ou colar (Ctrl+V). A imagem fica guardada no navegador. */
export default function PrintField({ label, hint, value, onChange }: PrintFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    try {
      setIsUploading(true);
      setError(null);
      onChange(await imagemEmbutida(file));
    } catch (err) {
      console.error(err);
      setError("Não foi possível ler essa imagem.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div>
      <span className="text-xs font-bold text-muted-foreground uppercase">{label}</span>
      {value ? (
        <div className="mt-1 relative group rounded-xl overflow-hidden border border-border">
          <img src={value} alt={label} className="w-full max-h-44 object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute top-1.5 right-1.5 p-1.5 bg-black/70 text-white rounded-lg hover:bg-rose-500 transition-colors"
            title="Remover print"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div
          tabIndex={0}
          onPaste={(e) => {
            const file = imageFromClipboard(e);
            if (file) {
              e.preventDefault();
              e.stopPropagation();
              upload(file);
            }
          }}
          className="mt-1 p-3 bg-secondary/20 border border-dashed border-border rounded-xl text-center hover:border-primary/60 focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
        >
          {isUploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
          ) : (
            <div className="space-y-1">
              <ImagePlus className="w-5 h-5 text-muted-foreground mx-auto" />
              <p className="text-[11px] text-muted-foreground">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="font-bold text-primary hover:underline"
                >
                  Escolher imagem
                </button>{" "}
                ou selecione esta caixa e cole com <strong>Ctrl+V</strong>
                <Clipboard className="w-3 h-3 inline ml-1" />
              </p>
              {hint && <p className="text-[10px] text-muted-foreground/70">{hint}</p>}
            </div>
          )}
        </div>
      )}
      {error && <p className="text-[11px] text-rose-400 mt-1">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
