"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  if (!mounted) {
    return <div className={cn("h-9 w-[68px] rounded-full surface", className)} aria-hidden />;
  }

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={isDark ? "Mode terang" : "Mode gelap"}
      className={cn(
        "surface group relative flex h-9 w-[68px] items-center rounded-full p-1 transition-colors hover:border-[var(--border-strong)]",
        className,
      )}
    >
      {/* Knob */}
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={cn(
          "absolute h-7 w-7 rounded-full shadow-lg",
          isDark
            ? "left-1 bg-gradient-to-br from-indigo-400 to-violet-600 shadow-violet-600/40"
            : "left-[calc(100%-2rem)] bg-gradient-to-br from-amber-300 to-orange-500 shadow-orange-500/40",
        )}
      />
      <span className="relative z-10 flex w-full items-center justify-between px-[7px]">
        <Moon
          className={cn(
            "h-4 w-4 transition-colors",
            isDark ? "text-white" : "text-[var(--fg-muted)]",
          )}
          strokeWidth={2.2}
        />
        <Sun
          className={cn(
            "h-4 w-4 transition-colors",
            isDark ? "text-[var(--fg-muted)]" : "text-white",
          )}
          strokeWidth={2.2}
        />
      </span>
    </button>
  );
}
