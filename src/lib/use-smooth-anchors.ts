"use client";

import { useEffect } from "react";

/**
 * Gulir halus untuk tautan sesama halaman (`href="#..."`).
 *
 * Sengaja TIDAK memakai `scroll-behavior: smooth` di CSS. Durasi gulir bawaan
 * Blink ikut jarak, jadi lompatan dari nav ke bagian "Penilaian" yang berjarak
 * ribuan piksel berjalan lama sekali dan terasa seperti halaman kabur. Di sini
 * durasinya dipatok — sejauh apa pun jaraknya, perjalanannya selesai dalam
 * waktu yang sama.
 */
const DURATION_MS = 560;

/** Percepatan-perlambatan simetris: berangkat pelan, cepat di tengah, mendarat pelan. */
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Pastikan halaman ini selalu terbuka dari atas.
 *
 * Secara bawaan browser mengembalikan posisi gulir terakhir setiap kali sebuah
 * halaman dimuat ulang (`history.scrollRestoration === "auto"`). Untuk halaman
 * pendaratan hasilnya membingungkan: pengunjung menutup halaman di bagian
 * bawah, membukanya lagi, dan langsung mendarat di tengah tanpa pernah melihat
 * bagian atasnya.
 *
 * Nilainya dikembalikan saat komponen dilepas, supaya pemulihan posisi gulir di
 * halaman lain (misalnya kembali dari detail materi ke daftar) tetap bekerja.
 */
export function useOpenAtTop() {
  useEffect(() => {
    if (!("scrollRestoration" in history)) return;

    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";

    // Tautan ber-hash yang memang sengaja dibuka tetap dihormati.
    if (!window.location.hash) window.scrollTo(0, 0);

    return () => {
      history.scrollRestoration = previous;
    };
  }, []);
}

export function useSmoothAnchors() {
  useEffect(() => {
    let frame = 0;
    let stopUserScrollWatch: (() => void) | null = null;

    const stop = () => {
      cancelAnimationFrame(frame);
      stopUserScrollWatch?.();
      stopUserScrollWatch = null;
    };

    function handleClick(event: MouseEvent) {
      // Biarkan klik tengah, klik kanan, dan buka-di-tab-baru bekerja normal.
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const id = decodeURIComponent(anchor.getAttribute("href")!.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      event.preventDefault();

      // Jarak dari atas layar dibaca dari `scroll-margin-top` milik section itu
      // sendiri, jadi angkanya tidak pernah berbeda dengan hasil lompatan biasa
      // lewat URL ber-hash.
      const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const to = Math.max(0, Math.min(maxScroll, target.getBoundingClientRect().top + window.scrollY - offset));
      const from = window.scrollY;

      // URL sengaja TIDAK disentuh. Dulu di sini ada `history.pushState(#id)`,
      // dan akibatnya beranda yang dibuka ulang mendarat di tengah halaman:
      // hash-nya masih tertinggal di URL, lalu browser melompat ke jangkar itu
      // saat halaman dimuat. Untuk beranda dengan tiga jangkar, kemampuan
      // berbagi tautan ke satu bagian tidak sepadan dengan efek samping itu.
      stop();

      const distance = to - from;
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReducedMotion || Math.abs(distance) < 2) {
        window.scrollTo(0, to);
        return;
      }

      // Begitu pengguna menggulir sendiri, animasi dilepas — kalau tidak, layar
      // terasa melawan tangan.
      const cancel = () => stop();
      window.addEventListener("wheel", cancel, { passive: true });
      window.addEventListener("touchstart", cancel, { passive: true });
      stopUserScrollWatch = () => {
        window.removeEventListener("wheel", cancel);
        window.removeEventListener("touchstart", cancel);
      };

      const startedAt = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / DURATION_MS);
        window.scrollTo(0, from + distance * easeInOutCubic(progress));
        if (progress < 1) {
          frame = requestAnimationFrame(step);
        } else {
          stopUserScrollWatch?.();
          stopUserScrollWatch = null;
        }
      };
      frame = requestAnimationFrame(step);
    }

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
      stop();
    };
  }, []);
}
