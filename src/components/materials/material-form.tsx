"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  FileText,
  FileType2,
  Loader2,
  Sparkles,
  Type,
  Upload,
  X,
} from "lucide-react";
import { createMaterialAction, type ActionState } from "@/app/actions/materials";
import { cn, countWords } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";

const MIN_WORDS = 80;
const ACCEPTED = ".pdf,.docx,.txt,.md";

type Mode = "text" | "file";

export function MaterialForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createMaterialAction,
    {},
  );
  const [mode, setMode] = useState<Mode>("text");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const words = countWords(content);
  const ready = mode === "text" ? words >= MIN_WORDS : Boolean(file);

  // Ganti mode ⇒ bersihkan input mode sebelumnya agar tidak ikut terkirim.
  useEffect(() => {
    if (mode === "text") setFile(null);
    else setContent("");
  }, [mode]);

  function pickFile(next: File | null) {
    if (!next) return;
    const ok = /\.(pdf|docx|txt|md)$/i.test(next.name);
    if (!ok) return;
    setFile(next);
  }

  return (
    <form action={formAction}>
      <Card className="overflow-hidden p-1.5">
        {/* Tab pemilih sumber */}
        <div className="relative m-1 flex gap-1 rounded-2xl bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] p-1">
          {(
            [
              { id: "text", label: "Tulis / Tempel", icon: Type },
              { id: "file", label: "Unggah File", icon: Upload },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                mode === tab.id ? "text-[var(--fg)]" : "text-[var(--fg-muted)]",
              )}
            >
              {mode === tab.id && (
                <motion.span
                  layoutId="mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[var(--card-solid)] shadow-sm"
                />
              )}
              <tab.icon className="relative h-4 w-4" />
              <span className="relative">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-5 pt-4">
          <AnimatePresence mode="wait">
            {mode === "text" ? (
              <motion.div
                key="text"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <div className="mb-2 flex items-end justify-between">
                  <Label htmlFor="content" className="mb-0">
                    Isi materi
                  </Label>
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      words >= MIN_WORDS ? "text-emerald-500" : "text-[var(--fg-muted)]",
                    )}
                  >
                    {words.toLocaleString("id-ID")} / {MIN_WORDS} kata
                  </span>
                </div>
                <Textarea
                  id="content"
                  name="content"
                  rows={14}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tempel catatan, rangkuman bab, atau materi kuliahmu di sini…"
                  className="min-h-[22rem] font-[450]"
                />
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      words >= MIN_WORDS ? "bg-emerald-500" : "gradient-brand",
                    )}
                    style={{ width: `${Math.min(100, (words / MIN_WORDS) * 100)}%` }}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="file"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <Label>Unggah dokumen</Label>
                <input
                  ref={inputRef}
                  type="file"
                  name="file"
                  accept={ACCEPTED}
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />

                {file ? (
                  <div className="flex items-center gap-4 rounded-2xl border border-brand-500/35 bg-brand-500/8 p-5">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-500/15 text-brand-500">
                      <FileType2 className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{file.name}</p>
                      <p className="text-muted mt-0.5 text-xs">
                        {(file.size / 1024 / 1024).toFixed(2)} MB ·{" "}
                        {file.name.split(".").pop()?.toUpperCase()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        if (inputRef.current) inputRef.current.value = "";
                      }}
                      className="text-muted rounded-lg p-2 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                      aria-label="Hapus file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped && inputRef.current) {
                        const dt = new DataTransfer();
                        dt.items.add(dropped);
                        inputRef.current.files = dt.files;
                        pickFile(dropped);
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-all",
                      dragging
                        ? "border-brand-500 bg-brand-500/10 scale-[1.01]"
                        : "border-[var(--border-strong)] hover:border-brand-500/50 hover:bg-brand-500/5",
                    )}
                  >
                    <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-brand-500/12">
                      <Upload className="h-7 w-7 text-brand-500" strokeWidth={1.9} />
                    </div>
                    <p className="text-sm font-semibold">
                      Lepaskan file di sini atau klik untuk memilih
                    </p>
                    <p className="text-muted mt-1.5 text-xs">
                      PDF, DOCX, TXT, atau MD · maksimal 15 MB
                    </p>
                    <div className="mt-4 flex gap-2">
                      {["PDF", "DOCX", "TXT", "MD"].map((ext) => (
                        <Badge key={ext} tone="neutral">
                          {ext}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-muted mt-3 flex items-start gap-1.5 text-xs leading-relaxed">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  PDF hasil scan atau foto tidak bisa dibaca karena tidak mengandung teks. Gunakan
                  PDF asli, atau salin-tempel isinya lewat tab sebelah.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Metadata opsional */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="title">
                Judul <span className="text-muted font-normal">(opsional)</span>
              </Label>
              <Input id="title" name="title" placeholder="Dibuat otomatis oleh AI" maxLength={120} />
            </div>
            <div>
              <Label htmlFor="subject">
                Mata pelajaran <span className="text-muted font-normal">(opsional)</span>
              </Label>
              <Input id="subject" name="subject" placeholder="Biologi, Sejarah, …" maxLength={60} />
            </div>
          </div>

          {state.error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm leading-relaxed text-rose-600 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {state.error}
            </motion.div>
          )}

          <div className="mt-6 flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-end">
            <p className="text-muted text-xs sm:mr-auto">
              Materimu hanya tersimpan di akunmu dan tidak dibagikan.
            </p>
            <Button type="submit" size="lg" disabled={!ready || pending} className="w-full gap-2 sm:w-auto">
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  AI sedang membaca…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Proses materi
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      <AnimatePresence>{pending && <ProcessingOverlay mode={mode} />}</AnimatePresence>
    </form>
  );
}

const TEXT_STEPS = [
  "Membersihkan dan merapikan teks…",
  "Membaca isi materi…",
  "Menyusun ringkasan dan poin kunci…",
  "Menyiapkan flashcard…",
];

const FILE_STEPS = [
  "Mengekstrak teks dari dokumen…",
  "Membersihkan dan merapikan teks…",
  "Membaca isi materi…",
  "Menyusun ringkasan dan poin kunci…",
  "Menyiapkan flashcard…",
];

function ProcessingOverlay({ mode }: { mode: Mode }) {
  const steps = mode === "file" ? FILE_STEPS : TEXT_STEPS;
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 2600);
    return () => clearInterval(id);
  }, [steps.length]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] backdrop-blur-md"
    >
      <div className="w-full max-w-sm px-6 text-center">
        <div className="relative mx-auto mb-7 grid h-24 w-24 place-items-center">
          <span className="gradient-brand absolute inset-0 animate-ping rounded-full opacity-20" />
          <span className="gradient-brand absolute inset-3 rounded-full opacity-25 blur-lg" />
          <FileText className="relative h-10 w-10 text-brand-500" strokeWidth={1.7} />
        </div>

        <h3 className="font-display text-xl font-bold">Memproses materimu</h3>

        <div className="mt-6 space-y-2.5 text-left">
          {steps.map((label, i) => (
            <div
              key={label}
              className={cn(
                "flex items-center gap-2.5 text-sm transition-opacity duration-500",
                i <= step ? "opacity-100" : "opacity-35",
              )}
            >
              {i < step ? (
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-500 text-[10px] text-white">
                  ✓
                </span>
              ) : i === step ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-500" />
              ) : (
                <span className="h-4 w-4 shrink-0 rounded-full border border-[var(--border-strong)]" />
              )}
              <span className={i === step ? "font-medium" : "text-muted"}>{label}</span>
            </div>
          ))}
        </div>

        <p className="text-muted mt-7 text-xs">Biasanya butuh 10–30 detik. Jangan tutup halaman.</p>
      </div>
    </motion.div>
  );
}
