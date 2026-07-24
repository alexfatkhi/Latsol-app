"use client";

import dynamic from "next/dynamic";

/**
 * Recharts adalah dependensi terbesar di aplikasi ini, dan grafik selalu
 * berada di bawah lipatan layar. Memuatnya lewat dynamic import mengeluarkan
 * recharts dari bundel awal, sehingga React bisa menyelesaikan hidrasi —
 * yaitu saat tombol mulai bisa diklik — jauh lebih cepat.
 */

function ChartSkeleton({ height }: { height: number }) {
  return (
    <div
      className="animate-pulse rounded-2xl bg-[color-mix(in_oklab,var(--fg)_5%,transparent)]"
      style={{ height }}
    />
  );
}

export const ScoreTrendChart = dynamic(
  () => import("./score-trend").then((m) => m.ScoreTrendChart),
  { ssr: false, loading: () => <ChartSkeleton height={260} /> },
);

export const TopicMasteryChart = dynamic(
  () => import("./topic-mastery").then((m) => m.TopicMasteryChart),
  { ssr: false, loading: () => <ChartSkeleton height={220} /> },
);
