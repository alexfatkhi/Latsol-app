"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertOctagon, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

const RELOAD_FLAG = "stale-bundle-reloaded";

/** Gagal memuat chunk = aset dari build lama sudah tidak ada di server. */
function isStaleBundleError(error: Error) {
  const text = `${error.name} ${error.message}`;
  return (
    /ChunkLoadError/i.test(text) ||
    /Loading chunk .* failed/i.test(text) ||
    /Loading CSS chunk .* failed/i.test(text) ||
    /Failed to fetch dynamically imported module/i.test(text) ||
    /error loading dynamically imported module/i.test(text)
  );
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError = isStaleBundleError(error);

  useEffect(() => {
    console.error(error);

    // Bundel basi: tab ini memegang HTML dari versi lama, lalu meminta berkas
    // JS yang namanya sudah berubah karena ada build baru. Satu kali muat ulang
    // menyelesaikannya. Penanda di sessionStorage mencegah putaran tanpa henti
    // kalau ternyata berkasnya memang benar-benar hilang.
    if (!isChunkError) return;
    if (sessionStorage.getItem(RELOAD_FLAG)) return;
    sessionStorage.setItem(RELOAD_FLAG, "1");
    window.location.reload();
  }, [error, isChunkError]);

  useEffect(() => {
    const id = setTimeout(() => sessionStorage.removeItem(RELOAD_FLAG), 8000);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-rose-500/12">
          <AlertOctagon className="h-9 w-9 text-rose-500" strokeWidth={1.7} />
        </div>
        <h1 className="font-display text-2xl font-bold">
          {isChunkError ? "Versi aplikasi sudah diperbarui" : "Ada yang tidak beres"}
        </h1>
        <p className="text-muted mx-auto mt-3 max-w-md text-sm leading-relaxed">
          {isChunkError
            ? "Halaman ini terbuka dari versi lama. Sedang dimuat ulang otomatis — kalau tidak berpindah sendiri, tekan tombol di bawah."
            : error.message || "Terjadi kesalahan tak terduga."}
        </p>
        {error.digest && !isChunkError && (
          <p className="text-muted mt-2 font-mono text-xs">Kode: {error.digest}</p>
        )}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            onClick={() => (isChunkError ? window.location.reload() : reset())}
            className="gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            {isChunkError ? "Muat ulang" : "Coba lagi"}
          </Button>
          <Link href="/dashboard">
            <Button variant="secondary" className="gap-2">
              <Home className="h-4 w-4" />
              Ke dasbor
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
