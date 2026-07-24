import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Lightbulb,
  ListChecks,
  Trash2,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteMaterialAction } from "@/app/actions/materials";
import { formatDate, formatDuration, scoreTextClass } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StartExamPanel } from "@/components/materials/start-exam-panel";
import { FlashcardDeck } from "@/components/materials/flashcard-deck";
import { ConfirmButton } from "@/components/ui/confirm-button";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const material = await prisma.material.findUnique({
    where: { id },
    select: { title: true },
  });
  return { title: material?.title ?? "Materi" };
}

export default async function MaterialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const material = await prisma.material.findFirst({
    where: { id, userId: user.id },
    include: {
      // Kartu yang paling lemah (box rendah / paling lama tidak diulang) maju
      // duluan — persis seperti yang dijanjikan teks di bawah judul Flashcard.
      // Sebelumnya urutannya selalu createdAt, jadi menekan "Sudah hafal" tidak
      // mengubah apa pun di sesi berikutnya.
      flashcards: { orderBy: [{ box: "asc" }, { nextReview: "asc" }, { createdAt: "asc" }] },
      quizzes: {
        orderBy: { createdAt: "desc" },
        include: {
          attempts: {
            where: { status: "GRADED" },
            orderBy: { submittedAt: "desc" },
            select: {
              id: true,
              score: true,
              passed: true,
              submittedAt: true,
              timeUsedSec: true,
            },
          },
        },
      },
    },
  });

  if (!material) notFound();

  const keyPoints = Array.isArray(material.keyPoints) ? (material.keyPoints as string[]) : [];
  const topics = Array.isArray(material.topics) ? (material.topics as string[]) : [];
  const allAttempts = material.quizzes.flatMap((quiz) =>
    quiz.attempts.map((attempt) => ({ ...attempt, quizTitle: quiz.title, isRemedial: quiz.isRemedial })),
  );
  const bestScore = allAttempts.length ? Math.max(...allAttempts.map((a) => a.score)) : null;

  const deleteMaterial = deleteMaterialAction.bind(null, material.id);

  return (
    <>
      <Link
        href="/materials"
        className="text-muted mb-5 inline-flex items-center gap-1.5 text-sm transition-colors hover:text-[var(--fg)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke materi
      </Link>

      <PageHeader
        eyebrow={material.subject ?? "Umum"}
        title={material.title}
        description={material.summary ?? undefined}
        actions={
          <form action={deleteMaterial}>
            <ConfirmButton
              variant="ghost"
              size="icon"
              tone="danger"
              confirmTitle={`Hapus "${material.title}"?`}
              confirmMessage={`Seluruh ${material.quizzes.length} ujian, hasil, dan ${material.flashcards.length} flashcard materi ini ikut terhapus. Tindakan ini tidak bisa dibatalkan.`}
              confirmLabel="Ya, hapus"
              cancelLabel="Batal"
              aria-label="Hapus materi"
              className="hover:text-rose-500"
            >
              <Trash2 className="h-4 w-4" />
            </ConfirmButton>
          </form>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge tone="brand">
          <FileText className="h-3.5 w-3.5" />
          {material.sourceType}
          {material.fileName ? ` · ${material.fileName}` : ""}
        </Badge>
        <Badge tone="neutral">{material.wordCount.toLocaleString("id-ID")} kata</Badge>
        <Badge tone="neutral">{formatDate(material.createdAt)}</Badge>
        {bestScore !== null && (
          <Badge tone={bestScore >= 80 ? "emerald" : "amber"}>
            Nilai terbaik {bestScore.toFixed(1)}
          </Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="stagger-list space-y-6 lg:col-span-2">
          {/* Poin kunci */}
          {keyPoints.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-[18px] w-[18px] text-amber-500" />
                  Poin-poin kunci
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {keyPoints.map((point, i) => (
                    <li key={point} className="flex gap-3">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-500/15 text-[11px] font-bold text-brand-500">
                        {i + 1}
                      </span>
                      <span className="text-muted text-sm leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>

                {topics.length > 0 && (
                  <div className="mt-6 border-t border-[var(--border)] pt-5">
                    <p className="text-muted mb-2.5 text-xs font-medium">Sub-topik yang dicakup</p>
                    <div className="flex flex-wrap gap-1.5">
                      {topics.map((topic) => (
                        <Badge key={topic} tone="violet">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Flashcards */}
          {material.flashcards.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-[18px] w-[18px] text-violet-500" />
                  Flashcard ({material.flashcards.length})
                </CardTitle>
                <p className="text-muted text-sm">
                  Pemanasan sebelum ujian. Kartu yang belum hafal akan muncul lagi lebih cepat.
                </p>
              </CardHeader>
              <CardContent>
                <FlashcardDeck
                  cards={material.flashcards.map((card) => ({
                    id: card.id,
                    front: card.front,
                    back: card.back,
                    topic: card.topic,
                    box: card.box,
                  }))}
                  materialId={material.id}
                />
              </CardContent>
            </Card>
          )}

          {/* Riwayat ujian materi ini */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ListChecks className="h-[18px] w-[18px] text-sky-500" />
                Riwayat ujian materi ini
              </CardTitle>
            </CardHeader>
            <CardContent>
              {allAttempts.length === 0 ? (
                <p className="text-muted py-6 text-center text-sm">
                  Belum ada ujian untuk materi ini. Mulai yang pertama dari panel di samping.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {allAttempts.map((attempt) => (
                    <Link
                      key={attempt.id}
                      href={`/result/${attempt.id}`}
                      className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)]"
                    >
                      <span
                        className={`font-display w-12 shrink-0 text-center text-xl font-extrabold ${scoreTextClass(attempt.score)}`}
                      >
                        {attempt.score.toFixed(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{attempt.quizTitle}</p>
                        <div className="text-muted mt-0.5 flex items-center gap-3 text-xs">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(attempt.timeUsedSec)}
                          </span>
                          {attempt.submittedAt && <span>{formatDate(attempt.submittedAt)}</span>}
                        </div>
                      </div>
                      {attempt.isRemedial && <Badge tone="violet">Remedial</Badge>}
                      <Badge tone={attempt.passed ? "emerald" : "rose"}>
                        {attempt.passed ? "Lulus" : "Remedial"}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Isi materi */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-[18px] w-[18px] text-emerald-500" />
                Isi materi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <details className="group">
                <summary className="text-muted cursor-pointer list-none text-sm transition-colors select-none hover:text-[var(--fg)]">
                  <span className="group-open:hidden">▸ Tampilkan teks lengkap</span>
                  <span className="hidden group-open:inline">▾ Sembunyikan teks</span>
                </summary>
                <div className="text-muted mt-4 max-h-[32rem] overflow-y-auto rounded-2xl bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] p-5 text-sm leading-relaxed whitespace-pre-wrap">
                  {material.content}
                </div>
              </details>
            </CardContent>
          </Card>
        </div>

        {/* Panel ujian */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <StartExamPanel materialId={material.id} wordCount={material.wordCount} />
        </div>
      </div>
    </>
  );
}
