import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { Aurora } from "@/components/aurora";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="relative grid min-h-dvh place-items-center px-5 text-center">
      <Aurora />
      <div>
        <div className="relative mx-auto mb-7 grid h-24 w-24 place-items-center">
          <span className="gradient-brand absolute inset-0 rounded-3xl opacity-12" />
          <span className="gradient-brand absolute inset-0 rounded-3xl opacity-20 blur-xl" />
          <Compass className="relative h-11 w-11 text-brand-500" strokeWidth={1.6} />
        </div>
        <p className="font-display gradient-text text-6xl font-extrabold">404</p>
        <h1 className="font-display mt-3 text-2xl font-bold">Halaman tidak ditemukan</h1>
        <p className="text-muted mx-auto mt-3 max-w-sm text-sm leading-relaxed">
          Tautan yang kamu buka sudah tidak ada, atau materinya sudah dihapus.
        </p>
        <Link href="/dashboard" className="mt-8 inline-block">
          <Button size="lg" className="gap-2">
            <Home className="h-4 w-4" />
            Kembali ke dasbor
          </Button>
        </Link>
      </div>
    </div>
  );
}
