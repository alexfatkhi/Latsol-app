import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, FileType2, Plus, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, scoreTextClass } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/field";
import { EmptyState, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Materi" };
export const dynamic = "force-dynamic";

const SOURCE_TONE = { TEXT: "neutral", PDF: "rose", DOCX: "sky" } as const;

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q } = await searchParams;
  const query = q?.trim();

  const materials = await prisma.material.findMany({
    where: {
      userId: user.id,
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" as const } },
              { subject: { contains: query, mode: "insensitive" as const } },
              { summary: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      subject: true,
      summary: true,
      wordCount: true,
      sourceType: true,
      createdAt: true,
      _count: { select: { quizzes: true, flashcards: true } },
      quizzes: {
        select: {
          attempts: {
            where: { status: "GRADED" },
            orderBy: { submittedAt: "desc" },
            take: 1,
            select: { score: true, passed: true },
          },
        },
      },
    },
  });

  const withBest = materials.map((material) => {
    const scores = material.quizzes.flatMap((quiz) => quiz.attempts.map((a) => a.score));
    return {
      ...material,
      bestScore: scores.length ? Math.max(...scores) : null,
      attemptCount: scores.length,
    };
  });

  return (
    <>
      <PageHeader
        eyebrow="Perpustakaan"
        title="Materi belajarmu"
        description={`${materials.length} materi tersimpan. Pilih salah satu untuk mulai ujian atau mengulang flashcard.`}
        actions={
          <Link href="/materials/new">
            <Button className="group gap-2">
              <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
              Materi Baru
            </Button>
          </Link>
        }
      />

      <form className="relative mb-6 max-w-md">
        <Search className="text-muted pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2" />
        <Input
          name="q"
          defaultValue={query ?? ""}
          placeholder="Cari judul, mata pelajaran, atau isi ringkasan…"
          className="pl-11"
        />
      </form>

      {withBest.length === 0 ? (
        <EmptyState
          icon={query ? Search : BookOpen}
          title={query ? "Tidak ada yang cocok" : "Belum ada materi"}
          description={
            query
              ? `Tidak ditemukan materi yang cocok dengan "${query}". Coba kata kunci lain.`
              : "Tambahkan materi pertamamu — tempel teks atau unggah PDF/DOCX — lalu ubah jadi paket soal lengkap."
          }
          action={
            query ? (
              <Link href="/materials">
                <Button variant="secondary">Bersihkan pencarian</Button>
              </Link>
            ) : (
              <Link href="/materials/new">
                <Button size="lg" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Tambah materi
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {withBest.map((material) => (
            <Link key={material.id} href={`/materials/${material.id}`} className="group">
              <Card hover className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-500/12 text-brand-500">
                      <FileType2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold transition-colors group-hover:text-brand-500">
                        {material.title}
                      </h3>
                      <p className="text-muted mt-0.5 truncate text-xs">
                        {material.subject ?? "Umum"} · {formatDate(material.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Badge tone={SOURCE_TONE[material.sourceType]}>{material.sourceType}</Badge>
                </div>

                {material.summary && (
                  <p className="text-muted mt-4 line-clamp-2 text-sm leading-relaxed">
                    {material.summary}
                  </p>
                )}

                <div className="mt-auto flex items-center gap-4 border-t border-[var(--border)] pt-4 text-xs">
                  <span className="text-muted">
                    {material.wordCount.toLocaleString("id-ID")} kata
                  </span>
                  <span className="text-muted">{material._count.quizzes} ujian</span>
                  <span className="text-muted">{material._count.flashcards} kartu</span>
                  {material.bestScore !== null && (
                    <span
                      className={`ml-auto font-display text-base font-bold ${scoreTextClass(material.bestScore)}`}
                    >
                      {material.bestScore.toFixed(0)}
                    </span>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
