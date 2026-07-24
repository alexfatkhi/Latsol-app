"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] select-none",
  {
    variants: {
      variant: {
        // `duration-300` + easing ditulis sebagai kelas, bukan di dalam utility,
        // karena `transition-all duration-200` di kelas dasar urutannya lebih
        // belakang di stylesheet dan akan menimpa deklarasi transition apa pun
        // yang ditulis di dalam @utility btn-primary.
        primary: "btn-primary duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        // Warna hover dicampur ke var(--card), BUKAN ke transparent.
        // `surface` memberi tombol ini latar yang pekat; mencampur ke
        // transparent akan MENGGANTI latar itu dengan warna 94% tembus
        // pandang, sehingga tombol kehilangan isinya dan aurora di belakang
        // menembus — terlihat seperti kotak abu-abu kusam di tema terang.
        secondary:
          "surface text-[var(--fg)] hover:border-brand-500/40 hover:bg-[color-mix(in_oklab,var(--color-brand-500)_9%,var(--card))]",
        outline:
          "border border-[var(--border-strong)] bg-transparent text-[var(--fg)] hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]",
        ghost:
          "text-[var(--fg-muted)] hover:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)] hover:text-[var(--fg)]",
        danger:
          "bg-rose-500/90 text-white shadow-lg shadow-rose-500/25 hover:bg-rose-500 hover:shadow-rose-500/40",
        success:
          "bg-emerald-500/90 text-white shadow-lg shadow-emerald-500/25 hover:bg-emerald-500",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

export { buttonVariants };
