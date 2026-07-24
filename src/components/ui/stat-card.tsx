import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

const TONES = {
  brand: "from-violet-500 to-fuchsia-500 shadow-violet-500/25",
  emerald: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
  amber: "from-amber-500 to-orange-500 shadow-amber-500/25",
  sky: "from-sky-500 to-cyan-400 shadow-sky-500/25",
  rose: "from-rose-500 to-pink-500 shadow-rose-500/25",
} as const;

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "brand",
  className,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <Card hover className={cn("p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted truncate text-xs font-medium">{label}</p>
          <p className="font-display mt-1.5 text-3xl leading-none font-extrabold">{value}</p>
          {hint && <p className="text-muted mt-2 truncate text-xs">{hint}</p>}
        </div>
        <div
          className={cn(
            "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br shadow-lg",
            TONES[tone],
          )}
        >
          <Icon className="h-[22px] w-[22px] text-white" strokeWidth={2.1} />
        </div>
      </div>
    </Card>
  );
}
