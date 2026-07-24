"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Grid3x3,
  Loader2,
  Send,
  Timer,
  X,
} from "lucide-react";
import { saveAnswerAction, submitAttemptAction } from "@/app/actions/quiz";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/field";

export type ExamQuestion = {
  id: string;
  order: number;
  type: "MCQ" | "ESSAY";
  prompt: string;
  options: string[];
  points: number;
  topic: string | null;
  difficulty: string;
};

type SavedAnswer = { selectedIndex: number | null; essayText: string | null };

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function ExamRunner({
  attemptId,
  title,
  materialTitle,
  isRemedial,
  passingGrade,
  deadlineAt,
  durationSec,
  questions,
  savedAnswers,
}: {
  attemptId: string;
  title: string;
  materialTitle: string;
  isRemedial: boolean;
  passingGrade: number;
  deadlineAt: string;
  durationSec: number;
  questions: ExamQuestion[];
  savedAnswers: Record<string, SavedAnswer>;
}) {
  const deadline = useMemo(() => new Date(deadlineAt).getTime(), [deadlineAt]);

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, SavedAnswer>>(() => {
    const initial: Record<string, SavedAnswer> = {};
    for (const question of questions) {
      initial[question.id] = savedAnswers[question.id] ?? { selectedIndex: null, essayText: null };
    }
    return initial;
  });
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.round((deadline - Date.now()) / 1000)),
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, startSubmit] = useTransition();

  const submittedRef = useRef(false);
  const essayTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const question = questions[current];
  const answeredCount = questions.filter((q) => {
    const answer = answers[q.id];
    return q.type === "MCQ"
      ? answer?.selectedIndex != null
      : Boolean(answer?.essayText?.trim());
  }).length;
  const progress = (answeredCount / questions.length) * 100;

  // ── Pengumpulan ────────────────────────────────────────────
  const submit = useCallback(
    (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setConfirmOpen(false);
      if (auto) toast.warning("Waktu habis — ujian dikumpulkan otomatis.");

      // Rampungkan autosave esai yang masih tertunda sebelum dinilai.
      for (const timer of Object.values(essayTimers.current)) clearTimeout(timer);
      const pending = questions
        .filter((q) => q.type === "ESSAY" && answers[q.id]?.essayText)
        .map((q) =>
          saveAnswerAction({
            attemptId,
            questionId: q.id,
            essayText: answers[q.id].essayText,
          }),
        );

      startSubmit(async () => {
        await Promise.allSettled(pending);
        await submitAttemptAction(attemptId);
      });
    },
    [attemptId, answers, questions],
  );

  // ── Timer ──────────────────────────────────────────────────
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) submit(true);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, submit]);

  // Peringatan menjelang habis
  const warnedRef = useRef({ five: false, one: false });
  useEffect(() => {
    if (remaining <= 300 && remaining > 60 && !warnedRef.current.five) {
      warnedRef.current.five = true;
      toast.warning("Sisa waktu 5 menit.");
    }
    if (remaining <= 60 && remaining > 0 && !warnedRef.current.one) {
      warnedRef.current.one = true;
      toast.error("Sisa waktu 1 menit!");
    }
  }, [remaining]);

  // Cegah keluar tanpa sengaja
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  // Navigasi keyboard
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.tagName === "TEXTAREA" || target.tagName === "INPUT") return;

      if (event.key === "ArrowRight") setCurrent((i) => Math.min(questions.length - 1, i + 1));
      if (event.key === "ArrowLeft") setCurrent((i) => Math.max(0, i - 1));

      if (question?.type === "MCQ" && /^[1-4]$/.test(event.key)) {
        pickOption(question.id, Number(event.key) - 1);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, questions.length]);

  // ── Perubahan jawaban ──────────────────────────────────────
  function pickOption(questionId: string, index: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: { ...prev[questionId], selectedIndex: index } }));
    setSaving(true);
    void saveAnswerAction({ attemptId, questionId, selectedIndex: index })
      .catch(() => toast.error("Gagal menyimpan jawaban. Periksa koneksimu."))
      .finally(() => setSaving(false));
  }

  function writeEssay(questionId: string, text: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: { ...prev[questionId], essayText: text } }));

    clearTimeout(essayTimers.current[questionId]);
    essayTimers.current[questionId] = setTimeout(() => {
      setSaving(true);
      void saveAnswerAction({ attemptId, questionId, essayText: text })
        .catch(() => toast.error("Gagal menyimpan jawaban."))
        .finally(() => setSaving(false));
    }, 900);
  }

  function toggleFlag(questionId: string) {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  const urgent = remaining <= 60;
  const warning = remaining <= 300;
  const unanswered = questions.length - answeredCount;

  if (!question) return null;

  return (
    <div className="min-h-dvh pb-32">
      {/* ── Bilah atas ───────────────────────────────────────── */}
      <header className="sticky top-0 z-40 glass border-b border-[var(--border)]">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{materialTitle}</p>
                <p className="text-muted truncate text-xs">
                  {isRemedial ? "Remedial · " : ""}
                  {questions.length} soal · KKM {passingGrade}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {saving && (
                <span className="text-muted hidden items-center gap-1.5 text-xs sm:flex">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  menyimpan
                </span>
              )}

              <div
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-sm font-bold tabular-nums transition-colors",
                  urgent
                    ? "animate-pulse border-rose-500/50 bg-rose-500/15 text-rose-500"
                    : warning
                      ? "border-amber-500/50 bg-amber-500/12 text-amber-500"
                      : "border-[var(--border)] bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]",
                )}
              >
                <Timer className="h-4 w-4" />
                {formatDuration(remaining)}
              </div>

              <Button
                variant="secondary"
                size="icon"
                onClick={() => setPaletteOpen(true)}
                aria-label="Buka palet soal"
                className="lg:hidden"
              >
                <Grid3x3 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Progres */}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_9%,transparent)]">
              <motion.div
                className="gradient-brand h-full rounded-full"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>
            <span className="text-muted shrink-0 text-xs tabular-nums">
              {answeredCount}/{questions.length} terjawab
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 pt-7">
        {/* ── Palet desktop ──────────────────────────────────── */}
        <div className="mb-6 hidden lg:block">
          <QuestionPalette
            questions={questions}
            answers={answers}
            flagged={flagged}
            current={current}
            onSelect={setCurrent}
          />
        </div>

        {/* ── Kartu soal ─────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.2 }}
            className="surface rounded-3xl p-6 sm:p-8"
          >
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <Badge tone="brand">Soal {question.order}</Badge>
              <Badge tone={question.type === "MCQ" ? "sky" : "violet"}>
                {question.type === "MCQ" ? "Pilihan Ganda" : "Esai"}
              </Badge>
              <Badge tone="neutral">
                {question.points} poin
              </Badge>
              {question.topic && <Badge tone="neutral">{question.topic}</Badge>}

              <button
                type="button"
                onClick={() => toggleFlag(question.id)}
                className={cn(
                  "ml-auto flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  flagged.has(question.id)
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-500"
                    : "text-muted border-[var(--border)] hover:border-amber-500/40 hover:text-amber-500",
                )}
              >
                <Flag
                  className={cn("h-3.5 w-3.5", flagged.has(question.id) && "fill-current")}
                />
                {flagged.has(question.id) ? "Ditandai" : "Tandai ragu"}
              </button>
            </div>

            <p className="text-lg leading-relaxed font-medium text-pretty">{question.prompt}</p>

            {question.type === "MCQ" ? (
              <div className="mt-7 space-y-2.5">
                {question.options.map((option, index) => {
                  const selected = answers[question.id]?.selectedIndex === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => pickOption(question.id, index)}
                      className={cn(
                        "group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all",
                        selected
                          ? "border-brand-500/60 bg-brand-500/10 ring-1 ring-brand-500/30"
                          : "border-[var(--border)] hover:border-brand-500/40 hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)]",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm font-bold transition-colors",
                          selected
                            ? "gradient-brand text-white"
                            : "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] text-[var(--fg-muted)] group-hover:text-[var(--fg)]",
                        )}
                      >
                        {LETTERS[index]}
                      </span>
                      <span className="pt-0.5 text-sm leading-relaxed">{option}</span>
                      {selected && <Check className="ml-auto h-5 w-5 shrink-0 text-brand-500" />}
                    </button>
                  );
                })}
                <p className="text-muted pt-1 text-xs">
                  Tekan angka 1–4 untuk memilih, ← → untuk berpindah soal.
                </p>
              </div>
            ) : (
              <div className="mt-7">
                <Textarea
                  value={answers[question.id]?.essayText ?? ""}
                  onChange={(event) => writeEssay(question.id, event.target.value)}
                  rows={10}
                  placeholder="Tulis jawabanmu di sini. Jelaskan dengan kalimatmu sendiri — parafrase yang benar tetap dinilai penuh."
                  className="min-h-[16rem]"
                />
                <div className="text-muted mt-2 flex justify-between text-xs">
                  <span>Jawaban tersimpan otomatis saat kamu berhenti mengetik.</span>
                  <span className="tabular-nums">
                    {(answers[question.id]?.essayText ?? "").trim().split(/\s+/).filter(Boolean)
                      .length}{" "}
                    kata
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* ── Navigasi ───────────────────────────────────────── */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => setCurrent((i) => Math.max(0, i - 1))}
            disabled={current === 0}
            className="gap-1.5"
          >
            <ChevronLeft className="h-4 w-4" />
            Sebelumnya
          </Button>

          <span className="text-muted text-sm tabular-nums">
            {current + 1} / {questions.length}
          </span>

          {current === questions.length - 1 ? (
            <Button onClick={() => setConfirmOpen(true)} className="gap-1.5">
              <Send className="h-4 w-4" />
              Kumpulkan
            </Button>
          ) : (
            <Button
              onClick={() => setCurrent((i) => Math.min(questions.length - 1, i + 1))}
              className="gap-1.5"
            >
              Berikutnya
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="text-muted text-sm underline-offset-4 transition-colors hover:text-[var(--fg)] hover:underline"
          >
            Selesai lebih awal? Kumpulkan sekarang
          </button>
        </div>
      </div>

      {/* ── Palet mobile ─────────────────────────────────────── */}
      <AnimatePresence>
        {paletteOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPaletteOpen(false)}
              className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm lg:hidden"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[75dvh] overflow-y-auto rounded-t-3xl border-t border-[var(--border)] bg-[var(--bg)] p-5 lg:hidden"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display font-bold">Palet soal</h3>
                <Button variant="ghost" size="icon" onClick={() => setPaletteOpen(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <QuestionPalette
                questions={questions}
                answers={answers}
                flagged={flagged}
                current={current}
                onSelect={(index) => {
                  setCurrent(index);
                  setPaletteOpen(false);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Konfirmasi kumpul ────────────────────────────────── */}
      <AnimatePresence>
        {confirmOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-3xl border border-[var(--border)] bg-[var(--card-solid)] p-7 shadow-2xl"
            >
              <div
                className={cn(
                  "mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl",
                  unanswered > 0 ? "bg-amber-500/15" : "bg-emerald-500/15",
                )}
              >
                {unanswered > 0 ? (
                  <AlertTriangle className="h-7 w-7 text-amber-500" />
                ) : (
                  <Check className="h-7 w-7 text-emerald-500" />
                )}
              </div>

              <h3 className="font-display text-center text-xl font-bold">Kumpulkan ujian?</h3>
              <p className="text-muted mt-2.5 text-center text-sm leading-relaxed">
                {unanswered > 0 ? (
                  <>
                    Masih ada{" "}
                    <span className="font-semibold text-amber-500">{unanswered} soal</span> yang
                    belum kamu jawab. Soal kosong otomatis bernilai nol.
                  </>
                ) : (
                  "Semua soal sudah terjawab. Setelah dikumpulkan, jawaban tidak bisa diubah lagi."
                )}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] p-3.5 text-center">
                <div>
                  <p className="font-display text-lg font-bold text-emerald-500">{answeredCount}</p>
                  <p className="text-muted text-[11px]">Terjawab</p>
                </div>
                <div className="border-x border-[var(--border)]">
                  <p className="font-display text-lg font-bold text-amber-500">{flagged.size}</p>
                  <p className="text-muted text-[11px]">Ditandai</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold">{formatDuration(remaining)}</p>
                  <p className="text-muted text-[11px]">Sisa waktu</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
                  Periksa lagi
                </Button>
                <Button onClick={() => submit(false)} className="gap-1.5">
                  <Send className="h-4 w-4" />
                  Ya, kumpulkan
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Overlay penilaian ────────────────────────────────── */}
      <AnimatePresence>{submitting && <GradingOverlay />}</AnimatePresence>
    </div>
  );
}

function QuestionPalette({
  questions,
  answers,
  flagged,
  current,
  onSelect,
}: {
  questions: ExamQuestion[];
  answers: Record<string, SavedAnswer>;
  flagged: Set<string>;
  current: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="surface rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
        <LegendDot className="gradient-brand" label="Sedang dibuka" />
        <LegendDot className="bg-emerald-500" label="Terjawab" />
        <LegendDot className="bg-amber-500" label="Ditandai ragu" />
        <LegendDot
          className="border border-[var(--border-strong)] bg-transparent"
          label="Belum dijawab"
        />
      </div>

      <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))]">
        {questions.map((question, index) => {
          const answer = answers[question.id];
          const answered =
            question.type === "MCQ"
              ? answer?.selectedIndex != null
              : Boolean(answer?.essayText?.trim());
          const isFlagged = flagged.has(question.id);
          const isCurrent = index === current;

          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onSelect(index)}
              title={`Soal ${question.order} — ${question.type === "MCQ" ? "Pilihan ganda" : "Esai"}`}
              className={cn(
                "relative grid h-9 place-items-center rounded-lg text-xs font-semibold transition-all",
                isCurrent
                  ? "gradient-brand scale-105 text-white shadow-md"
                  : isFlagged
                    ? "bg-amber-500/20 text-amber-600 ring-1 ring-amber-500/40 dark:text-amber-400"
                    : answered
                      ? "bg-emerald-500/18 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-400"
                      : "text-muted border border-[var(--border)] hover:border-brand-500/40",
              )}
            >
              {question.order}
              {question.type === "ESSAY" && (
                <span className="absolute right-1 bottom-0.5 text-[8px] opacity-70">E</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="text-muted flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 rounded-sm", className)} />
      {label}
    </span>
  );
}

const GRADING_STEPS = [
  "Mengunci lembar jawaban…",
  "Memeriksa pilihan ganda…",
  "Membaca jawaban esaimu…",
  "Mencocokkan dengan rubrik penilaian…",
  "Menghitung penguasaan tiap topik…",
  "Menyusun pembahasan dan saran belajar…",
];

function GradingOverlay() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, GRADING_STEPS.length - 1)), 3400);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[60] grid place-items-center bg-[color-mix(in_oklab,var(--bg)_88%,transparent)] backdrop-blur-md"
    >
      <div className="w-full max-w-sm px-6 text-center">
        <div className="relative mx-auto mb-8 grid h-28 w-28 place-items-center">
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-dashed border-brand-500/40"
          />
          <span className="gradient-brand absolute inset-5 rounded-full opacity-25 blur-xl" />
          <Check className="relative h-11 w-11 text-brand-500" strokeWidth={2} />
        </div>

        <h3 className="font-display text-xl font-bold">Menilai jawabanmu</h3>

        <div className="mt-7 space-y-2.5 text-left">
          {GRADING_STEPS.map((label, i) => (
            <div
              key={label}
              className={cn(
                "flex items-center gap-2.5 text-sm transition-opacity duration-500",
                i <= step ? "opacity-100" : "opacity-30",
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

        <p className="text-muted mt-8 text-xs">Esai dinilai satu per satu — mohon tunggu sebentar.</p>
      </div>
    </motion.div>
  );
}
