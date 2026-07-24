"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlarmClock, ArrowRight } from "lucide-react";
import { formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function ResumeBanner({
  attemptId,
  title,
  deadlineAt,
  questionCount,
}: {
  attemptId: string;
  title: string;
  deadlineAt: string;
  questionCount: number;
}) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.round((new Date(deadlineAt).getTime() - Date.now()) / 1000)),
  );

  useEffect(() => {
    const id = setInterval(() => {
      setRemaining(Math.max(0, Math.round((new Date(deadlineAt).getTime() - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [deadlineAt]);

  const expired = remaining <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 overflow-hidden rounded-3xl border border-amber-500/35 bg-gradient-to-r from-amber-500/12 via-orange-500/8 to-transparent p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-500/18">
            <AlarmClock className="h-6 w-6 text-amber-500" />
            {!expired && (
              <span className="absolute inset-0 animate-ping rounded-2xl bg-amber-500/20" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-amber-600 uppercase dark:text-amber-400">
              {expired ? "Waktu sudah habis" : "Ujian sedang berjalan"}
            </p>
            <p className="mt-0.5 truncate font-semibold">{title}</p>
            <p className="text-muted mt-0.5 text-xs">
              {questionCount} soal ·{" "}
              {expired ? (
                "Kumpulkan sekarang untuk melihat hasilnya"
              ) : (
                <>
                  sisa{" "}
                  <span className="font-mono font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                    {formatDuration(remaining)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <Link href={`/exam/${attemptId}`} className="shrink-0">
          <Button className="w-full gap-2 sm:w-auto">
            {expired ? "Kumpulkan" : "Lanjutkan"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </motion.div>
  );
}
