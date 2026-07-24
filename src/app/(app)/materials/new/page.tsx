import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MaterialForm } from "@/components/materials/material-form";

export const metadata: Metadata = { title: "Materi Baru" };

export default function NewMaterialPage() {
  return (
    <>
      <PageHeader
        eyebrow="Langkah 1 dari 2"
        title="Tambahkan materi belajarmu"
        description="Tempel teks langsung, atau unggah PDF/DOCX. AI akan meringkas isinya, menandai poin-poin kunci, dan menyiapkan flashcard sebelum kamu mulai ujian."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MaterialForm />
        </div>

        <aside className="space-y-4">
          <div className="surface rounded-3xl p-5">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-500" />
              <h3 className="text-sm font-semibold">Tips materi berkualitas</h3>
            </div>
            <ul className="space-y-3.5">
              {[
                {
                  t: "Minimal 80 kata",
                  d: "Materi terlalu pendek menghasilkan soal yang dangkal dan berulang.",
                },
                {
                  t: "Satu topik per materi",
                  d: "Pisahkan bab yang berbeda agar peta penguasaan per topik lebih akurat.",
                },
                {
                  t: "PDF harus bisa di-select",
                  d: "PDF hasil scan/foto tidak terbaca. Gunakan PDF asli atau salin-tempel manual.",
                },
                {
                  t: "Sertakan contoh & angka",
                  d: "Materi dengan contoh konkret memancing soal penerapan, bukan sekadar hafalan.",
                },
              ].map((tip) => (
                <li key={tip.t}>
                  <p className="text-sm font-medium">{tip.t}</p>
                  <p className="text-muted mt-0.5 text-xs leading-relaxed">{tip.d}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-brand-500/25 bg-brand-500/8 p-5">
            <h3 className="text-sm font-semibold">Berapa soal yang akan dibuat?</h3>
            <p className="text-muted mt-2 text-xs leading-relaxed">
              Jumlahnya mengikuti panjang materi — sekitar satu pilihan ganda tiap 100 kata dan
              satu esai tiap 600 kata.
            </p>
            <dl className="mt-4 space-y-2 text-xs">
              {[
                ["± 500 kata", "5 PG · 2 esai · 15 menit"],
                ["± 1.500 kata", "15 PG · 3 esai · 30 menit"],
                ["± 3.000 kata", "30 PG · 5 esai · 55 menit"],
              ].map(([left, right]) => (
                <div key={left} className="flex justify-between gap-3">
                  <dt className="text-muted">{left}</dt>
                  <dd className="text-right font-medium">{right}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </>
  );
}
