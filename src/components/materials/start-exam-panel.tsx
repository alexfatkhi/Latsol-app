"use client";

import { useActionState, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, BrainCircuit, Loader2, Play, Timer } from "lucide-react";
import type { Difficulty } from "@prisma/client";
import { startExamAction, type QuizActionState } from "@/app/actions/quiz";
import { buildBlueprint } from "@/lib/ai/blueprint";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/field";

const LEVELS: { id: Difficulty; label: string; desc: string }[] = [
  { id: "EASY", label: "Mudah", desc: "Definisi & fakta dasar" },
  { id: "MEDIUM", label: "Sedang", desc: "Pemahaman & penerapan" },
  { id: "HARD", label: "Sulit", desc: "Analisis & evaluasi" },
  { id: "MIXED", label: "Campuran", desc: "Seperti ujian sungguhan" },
];

export function StartExamPanel({
  materialId,
  wordCount,
  parentAttemptId,
  weakTopics = [],
}: {
  materialId: string;
  wordCount: number;
  parentAttemptId?: string;
  weakTopics?: string[];
}) {
  const [state, formAction, pending] = useActionState<QuizActionState, FormData>(
    startExamAction,
    {},
  );
  const [difficulty, setDifficulty] = useState<Difficulty>("MIXED");

  const plan = buildBlueprint(wordCount, difficulty);
  const isRemedial = Boolean(parentAttemptId);

  return (
    <form action={formAction}>
      <input type="hidden" name="materialId" value={materialId} />
      <input type="hidden" name="difficulty" value={difficulty} />
      {parentAttemptId && <input type="hidden" name="parentAttemptId" value={parentAttemptId} />}

      <Card className={cn("p-5", isRemedial && "border-amber-500/35 bg-amber-500/5")}>
        <div className="mb-5 flex items-center gap-2.5">
          <div
            className={cn(
              "grid h-10 w-10 place-items-center rounded-2xl",
              isRemedial ? "bg-amber-500/15 text-amber-500" : "bg-brand-500/12 text-brand-500",
            )}
          >
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-bold">
              {isRemedial ? "Ujian remedial" : "Mulai ujian"}
            </h3>
            <p className="text-muted text-xs">
              {isRemedial
                ? "Soal baru difokuskan ke topik yang tadi kamu jatuh"
                : "Soal disusun ulang setiap kali kamu mulai"}
            </p>
          </div>
        </div>

        {isRemedial && weakTopics.length > 0 && (
          <div className="mb-5 rounded-2xl border border-amber-500/25 bg-amber-500/8 p-3.5">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Fokus perbaikan
            </p>
            <p className="text-muted mt-1 text-xs leading-relaxed">{weakTopics.join(" · ")}</p>
          </div>
        )}

        <Label>Tingkat kesulitan</Label>
        <div className="grid grid-cols-2 gap-2">
          {LEVELS.map((level) => (
            <button
              key={level.id}
              type="button"
              onClick={() => setDifficulty(level.id)}
              className={cn(
                "rounded-2xl border p-3 text-left transition-all",
                difficulty === level.id
                  ? "border-brand-500/60 bg-brand-500/10 ring-1 ring-brand-500/30"
                  : "border-[var(--border)] hover:border-[var(--border-strong)]",
              )}
            >
              <p
                className={cn(
                  "text-sm font-semibold",
                  difficulty === level.id && "text-brand-500",
                )}
              >
                {level.label}
              </p>
              <p className="text-muted mt-0.5 text-[11px] leading-snug">{level.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] p-3.5 text-center">
          <div>
            <p className="font-display text-xl font-bold">{plan.mcqCount}</p>
            <p className="text-muted text-[11px]">Pilihan ganda</p>
          </div>
          <div className="border-x border-[var(--border)]">
            <p className="font-display text-xl font-bold">{plan.essayCount}</p>
            <p className="text-muted text-[11px]">Esai</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold">
              {Math.round(plan.durationSec / 60)}
              <span className="text-sm">m</span>
            </p>
            <p className="text-muted text-[11px]">Durasi</p>
          </div>
        </div>

        <p className="text-muted mt-3 flex items-center justify-center gap-1.5 text-[11px]">
          <Timer className="h-3 w-3" />
          Timer {formatDuration(plan.durationSec)} · KKM 80 untuk lulus
        </p>

        {state.error && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-600 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {state.error}
          </div>
        )}

        <Button type="submit" size="lg" className="mt-5 w-full gap-2" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyusun soal…
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              {isRemedial ? "Mulai remedial" : "Mulai ujian sekarang"}
            </>
          )}
        </Button>
      </Card>

      <AnimatePresence>
        {pending && <GeneratingOverlay mcq={plan.mcqCount} essay={plan.essayCount} />}
      </AnimatePresence>
    </form>
  );
}

function GeneratingOverlay({ mcq, essay }: { mcq: number; essay: number }) {
  const steps = [
    "Membaca ulang seluruh materi…",
    `Menyusun ${mcq} soal pilihan ganda…`,
    "Merancang pengecoh yang masuk akal…",
    `Menulis ${essay} soal esai dan rubriknya…`,
    "Menyiapkan pembahasan tiap soal…",
    "Menyalakan timer ujian…",
  ];

  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 4200);
    return () => clearInterval(id);
  }, [steps.length]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-[color-mix(in_oklab,var(--bg)_85%,transparent)] backdrop-blur-md"
    >
      <div className="w-full max-w-sm px-6 text-center">
        <div className="relative mx-auto mb-8 grid h-28 w-28 place-items-center">
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-dashed border-brand-500/35"
          />
          <span className="gradient-brand absolute inset-4 rounded-full opacity-25 blur-xl" />
          <BrainCircuit className="relative h-11 w-11 text-brand-500" strokeWidth={1.7} />
        </div>

        <h3 className="font-display text-xl font-bold">Menyusun ujianmu</h3>
        <p className="text-muted mt-2 text-sm">
          {mcq} pilihan ganda · {essay} esai
        </p>

        <div className="mt-7 space-y-2.5 text-left">
          {steps.map((label, i) => (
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

        <p className="text-muted mt-8 text-xs leading-relaxed">
          Materi panjang bisa memakan waktu sampai satu menit.
          <br />
          Jangan tutup atau muat ulang halaman ini.
        </p>
      </div>
    </motion.div>
  );
}
