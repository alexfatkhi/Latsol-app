"use client";

import { usePathname } from "next/navigation";

/**
 * Animasi masuk tiap halaman.
 *
 * `key={pathname}` membuat React memasang ulang bungkus ini setiap kali rute
 * berganti, sehingga animasi CSS-nya terputar lagi — tanpa perlu pustaka
 * animasi apa pun di bundel.
 *
 * Hanya opacity dan transform yang dianimasikan. Keduanya ditangani compositor,
 * jadi tidak memicu layout maupun repaint dan tetap 60fps.
 *
 * `children` tetap komponen server: ia hanya dilewatkan sebagai prop, bukan
 * ikut jadi bagian klien.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div key={pathname} className="page-enter">
      {children}
    </div>
  );
}
