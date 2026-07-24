"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const TONE_STOPS: Record<string, [string, string]> = {
  emerald: ["#10b981", "#14b8a6"],
  sky: ["#0ea5e9", "#22d3ee"],
  amber: ["#f59e0b", "#f97316"],
  rose: ["#f43f5e", "#ec4899"],
};

export function ScoreRing({
  score,
  size = 200,
  stroke = 14,
  tone = "emerald",
  label,
  className,
}: {
  score: number;
  size?: number;
  stroke?: number;
  tone?: keyof typeof TONE_STOPS;
  label?: string;
  className?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score));
  const [from, to] = TONE_STOPS[tone] ?? TONE_STOPS.emerald;
  const gradientId = `ring-${tone}`;

  return (
    <div className={cn("relative", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-[color-mix(in_oklab,var(--fg)_9%,transparent)]"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (pct / 100) * circumference }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          style={{ filter: `drop-shadow(0 0 10px ${from}55)` }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.75 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.45, type: "spring", stiffness: 220, damping: 18 }}
          className="font-display text-5xl font-extrabold tabular-nums"
          style={{ color: from }}
        >
          {score.toFixed(1)}
        </motion.span>
        {label && <span className="text-muted mt-1 text-xs font-medium">{label}</span>}
      </div>
    </div>
  );
}
