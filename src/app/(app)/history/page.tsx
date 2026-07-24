import Link from "next/link";
import type { Metadata } from "next";
import { Clock, History, ListChecks, Plus, Target, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatDuration, gradeLetter, scoreTextClass } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Riwayat" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { id: "all", label: "Semua" },
  { id: "passed", label: "Lulus" },
  { id: "failed", label: "Remedial" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const user = await requireUser();
  const { filter } = await searchParams;
  const active: FilterId = FILTERS.some((f) => f.id === filter) ? (filter as FilterId) : "all";

  const attempts = await prisma.attempt.findMany({
    where: {
      userId: user.id,
      status: "GRADED",
      ...(active === "passed" ? { passed: true } : {}),
      ...(active === "failed" ? { passed: false } : {}),
    },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      score: true,
      passed: true,
      submittedAt: true,
      timeUsedSec: true,
      mcqScore: true,
      essayScore: true,
      quiz: {
        select: {
          title: true,
          isRemedial: true,
          difficulty: true,
          mcqCount: true,
          essayCount: true,
          material: { select: { id: true, title: true, subject: true } },
        },
      },
    },
  });

  const all = await prisma.attempt.findMany({
    where: { userId: user.id, status: "GRADED" },
    select: { score: true, passed: true, timeUsedSec: true },
  });

  const total = all.length;
  const average = total > 0 ? all.reduce((s, a) => s + a.score, 0) / total : 0;
  const passedCount = all.filter((a) => a.passed).length;
  const totalTime = all.reduce((s, a) => s + a.timeUsedSec, 0);

  return (
    <>
      <PageHeader
        eyebrow="Rekam jejak"
        title="Riwayat ujian"
        description="Semua ujian yang pernah kamu kerjakan, lengkap dengan nilai dan pembahasannya."
        actions={
          <Link href="/materials">
            <Button variant="secondary" className="gap-2">
              <Plus className="h-4 w-4" />
              Ujian baru
            </Button>
          </Link>
        }
      />

      {total > 0 && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={ListChecks} label="Total ujian" value={total} tone="brand" />
          <StatCard
            icon={Target}
            label="Rata-rata"
            value={average.toFixed(1)}
            hint={`Predikat ${gradeLetter(average)}`}
            tone={average >= 80 ? "emerald" : "amber"}
          />
          <StatCard
            icon={TrendingUp}
            label="Lulus"
            value={`${passedCount}/${total}`}
            hint={`${((passedCount / total) * 100).toFixed(0)}% tingkat kelulusan`}
            tone="sky"
          />
          <StatCard
            icon={Clock}
            label="Total waktu belajar"
            value={`${Math.round(totalTime / 60)}m`}
            hint={`≈ ${(totalTime / 3600).toFixed(1)} jam`}
            tone="amber"
          />
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <Link key={option.id} href={`/history?filter=${option.id}`}>
            <span
              className={
                active === option.id
                  ? "inline-block rounded-full border border-brand-500/50 bg-brand-500/12 px-4 py-1.5 text-xs font-medium text-brand-600 dark:text-brand-300"
                  : "text-muted inline-block rounded-full border border-[var(--border)] px-4 py-1.5 text-xs font-medium transition-colors hover:border-[var(--border-strong)]"
              }
            >
              {option.label}
            </span>
          </Link>
        ))}
      </div>

      {attempts.length === 0 ? (
        <EmptyState
          icon={History}
          title={total === 0 ? "Belum ada ujian" : "Tidak ada yang cocok"}
          description={
            total === 0
              ? "Setelah kamu menyelesaikan ujian pertama, semua nilai dan pembahasannya akan tersimpan di sini."
              : "Tidak ada ujian pada filter ini. Coba filter yang lain."
          }
          action={
            total === 0 ? (
              <Link href="/materials/new">
                <Button size="lg" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Tambah materi
                </Button>
              </Link>
            ) : (
              <Link href="/history">
                <Button variant="secondary">Tampilkan semua</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="stagger-list space-y-3">
          {attempts.map((attempt) => (
            <Link key={attempt.id} href={`/result/${attempt.id}`}>
              <Card hover className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p
                      className={`font-display text-3xl leading-none font-extrabold ${scoreTextClass(attempt.score)}`}
                    >
                      {attempt.score.toFixed(0)}
                    </p>
                    <p className="text-muted mt-1 text-[10px]">
                      {gradeLetter(attempt.score)}
                    </p>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{attempt.quiz.material.title}</p>
                    <p className="text-muted mt-0.5 truncate text-xs">
                      {attempt.quiz.material.subject ?? "Umum"} · {attempt.quiz.mcqCount} PG +{" "}
                      {attempt.quiz.essayCount} esai
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  <span className="text-muted flex items-center gap-1 text-xs">
                    <Clock className="h-3 w-3" />
                    {formatDuration(attempt.timeUsedSec)}
                  </span>
                  <span className="text-muted text-xs">
                    {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "—"}
                  </span>
                  {attempt.quiz.isRemedial && <Badge tone="violet">Remedial</Badge>}
                  <Badge tone={attempt.passed ? "emerald" : "rose"}>
                    {attempt.passed ? "Lulus" : "Belum lulus"}
                  </Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
