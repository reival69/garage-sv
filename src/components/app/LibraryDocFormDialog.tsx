// Garage — upload / edit a Biblioteca PDF. Upload extracts the text in the
// browser (pdf.js) with a progress bar. All writes go through lib/library.

import { useEffect, useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LIBRARY_CATEGORIES,
  MAX_PDF_BYTES,
  addLibraryDocument,
  formatBytes,
  updateLibraryDocument,
  type UploadProgress,
} from "@/lib/library";
import type { LibraryCategory, LibraryDocument } from "@/types";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  userName?: string;
  doc?: LibraryDocument | null; // edit mode when present
  onSaved?: () => void;
}

interface FormState {
  title: string;
  category: LibraryCategory;
  make: string;
  model: string;
  engine: string;
  yearFrom: string;
  yearTo: string;
}

const EMPTY: FormState = {
  title: "",
  category: "manual_taller",
  make: "",
  model: "",
  engine: "",
  yearFrom: "",
  yearTo: "",
};

// Reading pages = first 70 % of the bar, uploading = the rest.
function progressPercent(p: UploadProgress): number {
  if (p.stage === "read") return p.total ? (p.done / p.total) * 70 : 3;
  return 70 + p.fraction * 30;
}

function progressLabel(p: UploadProgress): string {
  if (p.stage === "upload") {
    return p.fraction >= 1
      ? "Sparar…"
      : `Laddar upp till servern… ${Math.round(p.fraction * 100)} %`;
  }
  return p.total ? `Läser sida ${p.done} av ${p.total}…` : "Öppnar PDF…";
}

const toYear = (v: string) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1950 && n <= 2100 ? n : undefined;
};

export function LibraryDocFormDialog({
  open,
  onOpenChange,
  tenantId,
  userName,
  doc,
  onSaved,
}: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = progress !== null;

  useEffect(() => {
    if (!open) return;
    setForm(
      doc
        ? {
            title: doc.title,
            category: doc.category,
            make: doc.make ?? "",
            model: doc.model ?? "",
            engine: doc.engine ?? "",
            yearFrom: doc.yearFrom ? String(doc.yearFrom) : "",
            yearTo: doc.yearTo ? String(doc.yearTo) : "",
          }
        : EMPTY,
    );
    setFile(null);
    setAccepted(false);
    setError(null);
    setProgress(null);
  }, [open, doc]);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const pickFile = (f: File | undefined) => {
    setError(null);
    if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") {
      setError("Endast PDF-filer kan laddas upp.");
      return;
    }
    if (f.size > MAX_PDF_BYTES) {
      setError(`PDF-filen är ${formatBytes(f.size)}; max är 50 MB.`);
      return;
    }
    setFile(f);
    if (!form.title) set("title", f.name.replace(/\.pdf$/i, ""));
  };

  const meta = () => ({
    title: form.title,
    category: form.category,
    make: form.make,
    model: form.model,
    engine: form.engine,
    yearFrom: toYear(form.yearFrom),
    yearTo: toYear(form.yearTo),
  });

  const submit = async () => {
    if (doc) {
      updateLibraryDocument(tenantId, doc.id, meta());
      toast.success("Dokumentet har uppdaterats");
      onSaved?.();
      onOpenChange(false);
      return;
    }
    if (!file) return setError("Välj en PDF.");
    if (!accepted) return setError("Bekräfta att du har rätt att använda dokumentet.");
    setError(null);
    setProgress({ stage: "read", done: 0, total: 0 });
    try {
      const saved = await addLibraryDocument(tenantId, file, meta(), userName, setProgress);
      if (saved.textPages === 0) {
        toast.warning("PDF-filen är uppladdad men saknar sökbar text", {
          description:
            "Det verkar vara ett inskannat dokument. Det går att öppna men visas inte i sökresultaten.",
        });
      } else {
        toast.success(`”${saved.title}” har lagts till`, {
          description: `${saved.pageCount} sidor indexerade.`,
        });
      }
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error && err.message
          ? `Det gick inte att behandla PDF-filen: ${err.message}`
          : "Det gick inte att behandla PDF-filen.",
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{doc ? "Redigera dokument" : "Ladda upp PDF"}</DialogTitle>
          <DialogDescription>
            {doc
              ? "Ändra titel, typ eller vilket fordon dokumentet gäller."
              : "Dokumentet sparas i verkstadens privata bibliotek och du kan söka i det från alla enheter."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!doc && (
            <div className="space-y-1.5">
              <Label>PDF-fil *</Label>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border px-4 py-4 text-left text-sm transition-colors hover:border-border-strong disabled:opacity-60"
              >
                <FileUp strokeWidth={1.5} className="h-5 w-5 shrink-0 text-muted-foreground" />
                {file ? (
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{file.name}</span>
                    <span className="text-xs text-muted-foreground">{formatBytes(file.size)}</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Välj en PDF (max 50 MB)</span>
                )}
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="lib-title">Titel</Label>
            <Input
              id="lib-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Verkstadshandbok Volvo V60"
              maxLength={140}
              disabled={busy}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Typ</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)} disabled={busy}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LIBRARY_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <fieldset className="space-y-3 rounded-xl border border-border p-3">
            <legend className="px-1 text-xs text-muted-foreground">
              Fordon som dokumentet gäller (valfritt; används för att föreslå det i arbetsordrar)
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lib-make">Märke</Label>
                <Input
                  id="lib-make"
                  value={form.make}
                  onChange={(e) => set("make", e.target.value)}
                  placeholder="Volvo"
                  maxLength={40}
                  disabled={busy}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lib-model">Modell</Label>
                <Input
                  id="lib-model"
                  value={form.model}
                  onChange={(e) => set("model", e.target.value)}
                  placeholder="V60"
                  maxLength={40}
                  disabled={busy}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="lib-engine">Motor</Label>
                <Input
                  id="lib-engine"
                  value={form.engine}
                  onChange={(e) => set("engine", e.target.value)}
                  placeholder="2.0 D4"
                  maxLength={40}
                  disabled={busy}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lib-yf">Från år</Label>
                <Input
                  id="lib-yf"
                  type="number"
                  inputMode="numeric"
                  value={form.yearFrom}
                  onChange={(e) => set("yearFrom", e.target.value)}
                  placeholder="2013"
                  disabled={busy}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lib-yt">Till år</Label>
                <Input
                  id="lib-yt"
                  type="number"
                  inputMode="numeric"
                  value={form.yearTo}
                  onChange={(e) => set("yearTo", e.target.value)}
                  placeholder="2021"
                  disabled={busy}
                />
              </div>
            </div>
          </fieldset>

          {!doc && (
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={accepted}
                onCheckedChange={(v) => setAccepted(v === true)}
                disabled={busy}
                className="mt-0.5"
              />
              <span>
                Jag bekräftar att verkstaden har rätt att använda dokumentet. Biblioteket är privat
                för verkstaden och delas inte med någon.
              </span>
            </label>
          )}

          {progress && (
            <div className="space-y-1.5">
              <Progress value={progressPercent(progress)} />
              <p className="text-xs text-muted-foreground">{progressLabel(progress)}</p>
            </div>
          )}

          {error && <p className="text-xs text-[var(--destructive)]">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Avbryt
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {doc ? "Spara" : busy ? "Bearbetar…" : "Ladda upp"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
