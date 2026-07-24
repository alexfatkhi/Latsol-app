import * as React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-brand-500 uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-2xl font-extrabold text-balance sm:text-3xl">{title}</h1>
        {description && (
          <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface flex flex-col items-center rounded-3xl px-6 py-16 text-center">
      <div className="relative mb-6 grid h-20 w-20 place-items-center">
        <div className="gradient-brand absolute inset-0 rounded-3xl opacity-12" />
        <div className="gradient-brand absolute inset-0 rounded-3xl opacity-20 blur-xl" />
        <Icon className="relative h-9 w-9 text-brand-500" strokeWidth={1.7} />
      </div>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="text-muted mt-2 max-w-sm text-sm leading-relaxed">{description}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
