"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PartyPopper, RefreshCw } from "lucide-react";

/** Confetti ringan tanpa dependensi tambahan. */
function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 42 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      duration: 2.6 + Math.random() * 1.8,
      rotate: Math.random() * 720 - 360,
      color: ["#a855f7", "#e879f9", "#38bdf8", "#10b981", "#fbbf24"][i % 5],
      size: 6 + Math.random() * 6,
    })),
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((piece) => (
        <motion.span
          key={piece.id}
          initial={{ y: -30, opacity: 1, rotate: 0 }}
          animate={{ y: 320, opacity: 0, rotate: piece.rotate }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: "easeIn" }}
          className="absolute rounded-[2px]"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size * 1.6,
            background: piece.color,
          }}
        />
      ))}
    </div>
  );
}

export function ResultHero({
  passed,
  score,
  passingGrade,
}: {
  passed: boolean;
  score: number;
  passingGrade: number;
}) {
  const [showConfetti, setShowConfetti] = useState(passed);

  useEffect(() => {
    if (!passed) return;
    const id = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(id);
  }, [passed]);

  const gap = passingGrade - score;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative mb-6 overflow-hidden rounded-3xl border p-7 text-center ${
        passed
          ? "border-emerald-500/35 bg-gradient-to-br from-emerald-500/15 via-teal-500/8 to-transparent"
          : "border-amber-500/35 bg-gradient-to-br from-amber-500/15 via-orange-500/8 to-transparent"
      }`}
    >
      {showConfetti && <Confetti />}

      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.15 }}
        className={`relative mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl ${
          passed ? "bg-emerald-500/20" : "bg-amber-500/20"
        }`}
      >
        {passed ? (
          <PartyPopper className="h-8 w-8 text-emerald-500" />
        ) : (
          <RefreshCw className="h-8 w-8 text-amber-500" />
        )}
      </motion.div>

      <h1 className="font-display relative text-2xl font-extrabold text-balance sm:text-3xl">
        {passed ? "Kamu lulus! 🎉" : "Belum lulus — saatnya remedial"}
      </h1>
      <p className="text-muted relative mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-balance">
        {passed ? (
          <>
            Nilaimu <span className="font-semibold text-emerald-500">{score.toFixed(1)}</span>,
            melewati KKM {passingGrade}. Materi ini sudah kamu kuasai — pertahankan.
          </>
        ) : (
          <>
            Nilaimu <span className="font-semibold text-amber-500">{score.toFixed(1)}</span>, kurang{" "}
            <span className="font-semibold text-amber-500">{gap.toFixed(1)} poin</span> dari KKM{" "}
            {passingGrade}. Pelajari pembahasan di bawah, lalu ambil ujian remedial yang
            difokuskan ke titik lemahmu.
          </>
        )}
      </p>
    </motion.div>
  );
}
