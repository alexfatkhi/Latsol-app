import { cn } from "@/lib/utils";

/**
 * Latar aurora.
 *
 * Versi sebelumnya memakai tiga lingkaran ~830px dengan `filter: blur(130px)`.
 * Pengukuran menunjukkan itu menjatuhkan scroll ke 24fps (71 dari 100 frame
 * tersendat); menyembunyikannya mengembalikan 60fps penuh. Penyebabnya bukan
 * animasinya, melainkan filter blur-nya sendiri — layer sebesar itu diraster
 * ulang setiap frame.
 *
 * Sekarang efek yang sama dibuat dengan radial-gradient. Gradien digambar
 * sekali lalu di-cache, tampilannya nyaris tak bisa dibedakan, dan biayanya
 * mendekati nol.
 */
export function Aurora({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)}
      style={{ contain: "strict" }}
    >
      <div className="grid-bg absolute inset-0" />

      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(60rem 45rem at 8% -12%, var(--glow-1), transparent 62%)",
            "radial-gradient(52rem 40rem at 96% -4%, var(--glow-2), transparent 62%)",
            "radial-gradient(48rem 38rem at 58% 48%, var(--glow-3), transparent 64%)",
          ].join(","),
        }}
      />
    </div>
  );
}
