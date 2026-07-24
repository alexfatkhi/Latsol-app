"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, Info, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";

type Tone = "danger" | "warning" | "info";

const TONE = {
  danger: {
    icon: Trash2,
    ring: "bg-rose-500/12 text-rose-500",
    glow: "bg-rose-500/25",
    variant: "danger" as const,
  },
  warning: {
    icon: AlertTriangle,
    ring: "bg-amber-500/12 text-amber-500",
    glow: "bg-amber-500/25",
    variant: "primary" as const,
  },
  info: {
    icon: Info,
    ring: "bg-brand-500/12 text-brand-500",
    glow: "bg-brand-500/25",
    variant: "primary" as const,
  },
};

/**
 * Tombol submit yang meminta konfirmasi lewat dialog milik aplikasi,
 * bukan `window.confirm` bawaan browser.
 *
 * Memakai elemen <dialog> asli, jadi jebakan fokus, tombol Esc, dan
 * lapisan teratas ditangani browser — tanpa pustaka tambahan.
 *
 * Dialognya tetap berada di dalam <form> pada pohon DOM (walau tampil di
 * lapisan teratas), sehingga tombol konfirmasi di dalamnya benar-benar
 * men-submit form induknya.
 */
export function ConfirmButton({
  confirmTitle = "Yakin mau melanjutkan?",
  confirmMessage,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  tone = "danger",
  children,
  className,
  ...props
}: ButtonProps & {
  confirmTitle?: string;
  confirmMessage: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: Tone;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const { pending } = useFormStatus();

  const t = TONE[tone];
  const Icon = t.icon;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Esc ditangani browser; sinkronkan state kita agar tidak melenceng.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setOpen(false);
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        loading={pending}
        className={className}
        {...props}
      >
        {children}
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-title"
        // Klik di luar kartu menutup dialog.
        onClick={(event) => {
          if (event.target === dialogRef.current) setOpen(false);
        }}
        className={cn(
          "m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-[var(--border)] bg-[var(--card-solid)] p-0 text-[var(--fg)] shadow-2xl",
          "backdrop:bg-black/55 backdrop:backdrop-blur-sm",
          "open:animate-confirm-in backdrop:open:animate-fade-in",
        )}
      >
        <div className="relative overflow-hidden rounded-3xl p-7 text-center">
          <div
            className={cn(
              "absolute -top-20 left-1/2 h-40 w-56 -translate-x-1/2 rounded-full blur-[70px]",
              t.glow,
            )}
          />

          <div className="relative">
            <div
              className={cn(
                "mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl",
                t.ring,
              )}
            >
              <Icon className="h-7 w-7" strokeWidth={1.9} />
            </div>

            <h2 id="confirm-title" className="font-display text-xl font-bold text-balance">
              {confirmTitle}
            </h2>
            <p className="text-muted mt-2.5 text-sm leading-relaxed text-balance">
              {confirmMessage}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                {cancelLabel}
              </Button>
              <Button type="submit" variant={t.variant} loading={pending}>
                {confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
