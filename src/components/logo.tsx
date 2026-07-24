import Image from "next/image";
import { cn } from "@/lib/utils";

/** Rasio asli berkas logo (720 × 314). */
const RATIO = 720 / 314;

/**
 * Logo Latsol.
 *
 * Berkas aslinya berupa krom perak — terbaca di latar gelap, tapi hilang di
 * latar terang. Karena itu ada dua varian, dan pergantiannya murni lewat CSS
 * (`dark:`) supaya tidak ada kedipan saat tema dibaca di sisi klien.
 */
export function Logo({
  className,
  height = 34,
  priority,
}: {
  className?: string;
  height?: number;
  priority?: boolean;
}) {
  const width = Math.round(height * RATIO);

  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      style={{ width, height }}
    >
      <Image
        src="/logo-light.png"
        alt="Latsol"
        width={width}
        height={height}
        priority={priority}
        className="absolute inset-0 h-full w-full object-contain dark:hidden"
      />
      <Image
        src="/logo.png"
        alt=""
        aria-hidden
        width={width}
        height={height}
        priority={priority}
        className="absolute inset-0 hidden h-full w-full object-contain dark:block"
      />
    </span>
  );
}

/** Versi ringkas untuk bilah sempit. */
export function LogoMark({ className }: { className?: string }) {
  return <Logo height={26} className={className} />;
}
