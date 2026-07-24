"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Lightbulb, Minus, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type ReviewItem = {
  id: string;
  order: number;
  type: "MCQ" | "ESSAY";
  prompt: string;
  options: string[];
  correctIndex: number | null;
  answerKey: string | null;
  rubric: string[];
  explanation: string;
  topic: string | null;
  points: number;
  selectedIndex: number | null;
  essayText: string | null;
  isCorrect: boolean | null;
  pointsAwarded: number;
  feedback: string | null;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];
type Filter = "all" | "wrong" | "mcq" | "essay";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "wrong", label: "Perlu diperbaiki" },
  { id: "mcq", label: "Pilihan ganda" },
  { id: "essay", label: "Esai" },
];

/** Esai dianggap perlu diperbaiki kalau poinnya di bawah 70% nilai maksimal. */
function needsWork(item: ReviewItem) {
  return item.type === "MCQ"
    ? item.isCorrect !== true
    : item.pointsAwarded < item.points * 0.7;
}

export function QuestionReview({ items }: { items: ReviewItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(items.filter(needsWork).map((item) => item.id)),
  );

  const visible = items.filter((item) => {
    if (filter === "wrong") return needsWork(item);
    if (filter === "mcq") return item.type === "MCQ";
    if (filter === "essay") return item.type === "ESSAY";
    return true;
  });

  const wrongCount = items.filter(needsWork).length;

  function toggle(id: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setFilter(option.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === option.id
                ? "border-brand-500/50 bg-brand-500/12 text-brand-600 dark:text-brand-300"
                : "text-muted border-[var(--border)] hover:border-[var(--border-strong)]",
            )}
          >
            {option.label}
            {option.id === "wrong" && wrongCount > 0 && (
              <span className="ml-1.5 text-rose-500">{wrongCount}</span>
            )}
          </button>
        ))}

        <button
          type="button"
          onClick={() =>
            setOpen(open.size === items.length ? new Set() : new Set(items.map((i) => i.id)))
          }
          className="text-muted ml-auto text-xs underline-offset-4 hover:underline"
        >
          {open.size === items.length ? "Tutup semua" : "Buka semua"}
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="text-muted py-10 text-center text-sm">
          Tidak ada soal pada filter ini — semuanya sudah kamu kuasai. 🎉
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <ReviewCard
              key={item.id}
              item={item}
              expanded={open.has(item.id)}
              onToggle={() => toggle(item.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewCard({
  item,
  expanded,
  onToggle,
}: {
  item: ReviewItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const isMcq = item.type === "MCQ";
  const correct = isMcq ? item.isCorrect === true : item.pointsAwarded >= item.points * 0.7;
  const partial = !isMcq && item.pointsAwarded > 0 && item.pointsAwarded < item.points * 0.7;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border transition-colors",
        correct
          ? "border-emerald-500/30 bg-emerald-500/4"
          : partial
            ? "border-amber-500/30 bg-amber-500/4"
            : "border-rose-500/30 bg-rose-500/4",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-[color-mix(in_oklab,var(--fg)_3%,transparent)]"
      >
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white",
            correct ? "bg-emerald-500" : partial ? "bg-amber-500" : "bg-rose-500",
          )}
        >
          {correct ? (
            <Check className="h-4 w-4" strokeWidth={3} />
          ) : partial ? (
            <Minus className="h-4 w-4" strokeWidth={3} />
          ) : (
            <X className="h-4 w-4" strokeWidth={3} />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">Soal {item.order}</Badge>
            <Badge tone={isMcq ? "sky" : "violet"}>{isMcq ? "PG" : "Esai"}</Badge>
            {item.topic && <Badge tone="neutral">{item.topic}</Badge>}
            <span
              className={cn(
                "ml-auto text-xs font-semibold tabular-nums",
                correct ? "text-emerald-500" : partial ? "text-amber-500" : "text-rose-500",
              )}
            >
              {item.pointsAwarded.toFixed(item.pointsAwarded % 1 === 0 ? 0 : 1)}/{item.points} poin
            </span>
          </div>
          <p className="text-sm leading-relaxed font-medium text-pretty">{item.prompt}</p>
        </div>

        <ChevronDown
          className={cn(
            "text-muted mt-1 h-4 w-4 shrink-0 transition-transform",
            expanded && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-4 px-4 pb-5 pl-[3.9rem]">
              {isMcq ? (
                <div className="space-y-2">
                  {item.options.map((option, index) => {
                    const isAnswer = index === item.correctIndex;
                    const isPicked = index === item.selectedIndex;
                    return (
                      <div
                        key={index}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border p-3 text-sm",
                          isAnswer
                            ? "border-emerald-500/45 bg-emerald-500/10"
                            : isPicked
                              ? "border-rose-500/45 bg-rose-500/10"
                              : "border-[var(--border)] opacity-65",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-bold",
                            isAnswer
                              ? "bg-emerald-500 text-white"
                              : isPicked
                                ? "bg-rose-500 text-white"
                                : "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]",
                          )}
                        >
                          {LETTERS[index]}
                        </span>
                        <span className="flex-1 leading-relaxed">{option}</span>
                        {isAnswer && (
                          <Badge tone="emerald" className="shrink-0">
                            Kunci
                          </Badge>
                        )}
                        {isPicked && !isAnswer && (
                          <Badge tone="rose" className="shrink-0">
                            Jawabanmu
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                  {item.selectedIndex === null && (
                    <p className="text-xs text-rose-500">Soal ini tidak kamu jawab.</p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-muted mb-1.5 text-xs font-semibold">Jawabanmu</p>
                    <div className="rounded-xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
                      {item.essayText?.trim() || (
                        <span className="text-rose-500">Tidak dijawab.</span>
                      )}
                    </div>
                  </div>

                  {item.feedback && (
                    <div className="rounded-xl border border-brand-500/30 bg-brand-500/8 p-3.5">
                      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Penilaian AI
                      </p>
                      <p className="text-sm leading-relaxed">{item.feedback}</p>
                    </div>
                  )}

                  {item.answerKey && (
                    <div>
                      <p className="text-muted mb-1.5 text-xs font-semibold">Kunci jawaban ideal</p>
                      <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3.5 text-sm leading-relaxed">
                        {item.answerKey}
                      </div>
                    </div>
                  )}

                  {item.rubric.length > 0 && (
                    <div>
                      <p className="text-muted mb-1.5 text-xs font-semibold">
                        Rubrik — poin yang dinilai
                      </p>
                      <ul className="space-y-1.5">
                        {item.rubric.map((point, i) => (
                          <li key={i} className="text-muted flex gap-2 text-sm leading-relaxed">
                            <span className="text-brand-500">•</span>
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Pembahasan
                </p>
                <p className="text-sm leading-relaxed">{item.explanation}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
