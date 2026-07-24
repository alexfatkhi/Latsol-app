import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { Aurora } from "@/components/aurora";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GoogleSignInButton } from "@/components/auth/google-button";

export const metadata: Metadata = { title: "Masuk" };

const AUTH_ERRORS: Record<string, string> = {
  OAuthAccountNotLinked:
    "Email ini sudah terdaftar lewat metode lain. Gunakan metode masuk yang sama seperti sebelumnya.",
  AccessDenied: "Akses ditolak. Kamu membatalkan proses masuk atau akun tidak diizinkan.",
  Configuration:
    "Konfigurasi Google OAuth belum lengkap. Isi AUTH_GOOGLE_ID dan AUTH_GOOGLE_SECRET di file .env.",
  Verification: "Tautan verifikasi sudah kedaluwarsa. Coba masuk sekali lagi.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const params = await searchParams;

  // Tanpa kredensial ini, tombol Google hanya akan berujung di halaman
  // error milik Google ("Missing required parameter: client_id").
  const googleReady = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  const demoEnabled =
    process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_LOGIN === "true";

  const errorMessage = params.error
    ? (AUTH_ERRORS[params.error] ?? "Terjadi kesalahan saat masuk. Silakan coba lagi.")
    : null;

  return (
    <div className="relative grid min-h-dvh place-items-center px-5 py-12">
      <Aurora />

      <div className="absolute top-5 right-5 left-5 flex items-center justify-between">
        <Link
          href="/"
          className="text-muted flex items-center gap-1.5 text-sm transition-colors hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Beranda
        </Link>
        <ThemeToggle />
      </div>

      <div className="page-enter w-full max-w-md">
        <Card className="noise relative overflow-hidden rounded-4xl p-8 sm:p-10">
          <div className="absolute -top-28 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full bg-brand-500/25 blur-[90px]" />

          <div className="relative text-center">
            <Badge tone="brand" className="mb-5">
              <Sparkles className="h-3.5 w-3.5" />
              Gratis, tanpa kartu kredit
            </Badge>
            <h1 className="font-display text-2xl font-extrabold">Selamat datang kembali</h1>
            <p className="text-muted mt-2.5 text-sm leading-relaxed">
              Masuk untuk menyimpan materi, riwayat ujian, dan progres belajarmu.
            </p>
          </div>

          {errorMessage && (
            <div className="animate-pop mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm leading-relaxed text-rose-600 dark:text-rose-300">
              {errorMessage}
            </div>
          )}

          <div className="relative mt-8">
            {googleReady ? (
              <GoogleSignInButton callbackUrl={params.callbackUrl ?? "/dashboard"} />
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-5 text-center">
                <p className="text-sm font-medium">Login Google belum aktif</p>
                <p className="text-muted mx-auto mt-2 max-w-xs text-xs leading-relaxed">
                  <code className="font-mono">AUTH_GOOGLE_ID</code> dan{" "}
                  <code className="font-mono">AUTH_GOOGLE_SECRET</code> di file{" "}
                  <code className="font-mono">.env</code> masih kosong. Isi keduanya dari Google
                  Cloud Console lalu restart server. Panduannya ada di README.
                </p>
              </div>
            )}
          </div>

          {demoEnabled && (
            <div className="relative mt-4 rounded-2xl border border-dashed border-amber-500/40 bg-amber-500/6 p-4">
              <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                <strong>Akun demo.</strong>{" "}
                {googleReady
                  ? "Mau melewati Google? Masuk dengan akun demo."
                  : "Sementara Google belum disiapkan, masuk dengan akun demo untuk mencoba seluruh alur aplikasi."}{" "}
                Nyala karena ALLOW_DEMO_LOGIN aktif di .env.
              </p>
              <a
                href="/api/dev-login"
                className="mt-3 flex h-11 w-full items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
              >
                Masuk sebagai Pelajar Demo
              </a>
            </div>
          )}

          <ul className="mt-8 space-y-3 border-t border-[var(--border)] pt-7">
            {[
              "Materi & riwayat ujian tersimpan otomatis",
              "Streak harian, XP, dan lencana pencapaian",
              "Remedial adaptif berdasarkan topik lemahmu",
            ].map((item) => (
              <li key={item} className="text-muted flex items-center gap-2.5 text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                {item}
              </li>
            ))}
          </ul>
        </Card>

        <p className="text-muted mt-7 text-center text-xs leading-relaxed">
          Dengan masuk, kamu setuju materi yang kamu unggah disimpan pada akunmu
          <br className="hidden sm:block" /> dan diproses oleh AI untuk membuat soal.
        </p>
      </div>
    </div>
  );
}
