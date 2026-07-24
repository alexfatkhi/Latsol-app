import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "border-[var(--border)] bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] text-[var(--fg-muted)]",
        brand: "border-brand-500/30 bg-brand-500/12 text-brand-600 dark:text-brand-300",
        emerald: "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
        amber: "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300",
        rose: "border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300",
        sky: "border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300",
        violet: "border-violet-500/30 bg-violet-500/12 text-violet-700 dark:text-violet-300",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
