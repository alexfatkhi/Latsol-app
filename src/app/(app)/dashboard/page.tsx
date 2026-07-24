import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Flame,
  GraduationCap,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDuration, gradeLetter, levelFromXp, scoreTextClass } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { ScoreTrendChart } from "@/components/charts/lazy";
import { TopicMasteryChart } from "@/components/charts/lazy";
import { ResumeBanner } from "@/components/dashboard/resume-banner";

export const metadata: Metadata = { title: "Dasbor" };
export const dynamic = "force-dynamic";

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" })
      .format(new Date()),
  );
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

export default async function DashboardPage() {
  const user = await requireUser();

  const [profile, materials, attempts, inProgress, materialCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { xp: true, streak: true, longestStreak: true },
    }),
    prisma.material.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        subject: true,
        wordCount: true,
        createdAt: true,
        sourceType: true,
        _count: { select: { quizzes: true } },
      },
    }),
    prisma.attempt.findMany({
      where: { userId: user.id, status: "GRADED" },
      orderBy: { submittedAt: "asc" },
      select: {
        id: true,
        score: true,
        passed: true,
        submittedAt: true,
        timeUsedSec: true,
        weakTopics: true,
        quiz: { select: { title: true, isRemedial: true, materialId: true } },
      },
    }),
    prisma.attempt.findFirst({
      where: { userId: user.id, status: "IN_PROGRESS" },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        deadlineAt: true,
        quiz: { select: { title: true, mcqCount: true, essayCount: true } },
      },
    }),
    prisma.material.count({ where: { userId: user.id } }),
  ]);

  const total = attempts.length;
  const passedCount = attempts.filter((a) => a.passed).length;
  const average = total > 0 ? attempts.reduce((s, a) => s + a.score, 0) / total : 0;
  const best = total > 0 ? Math.max(...attempts.map((a) => a.score)) : 0;
  const passRate = total > 0 ? (passedCount / total) * 100 : 0;
  const { level } = levelFromXp(profile?.xp ?? 0);

  const trend = attempts.slice(-12).map((a, i) => ({
    label: a.submittedAt ? formatDate(a.submittedAt) : `#${i + 1}`,
    score: a.score,
    title: a.quiz.title,
  }));

  // Topik lemah yang paling sering muncul di ujian terakhir.
  const weakCount = new Map<string, number>();
  for (const attempt of attempts.slice(-10)) {
    const topics = Array.isArray(attempt.weakTopics) ? (attempt.weakTopics as string[]) : [];
    for (const topic of topics) weakCount.set(topic, (weakCount.get(topic) ?? 0) + 1);
  }
  const weakTopics = [...weakCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([topic, count]) => ({ topic, mastery: Math.max(8, 100 - count * 22) }));

  const recent = [...attempts].reverse().slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, level ${level}`}
        title={
          <>
            Siap menguji <span className="gradient-text">pemahamanmu</span> hari ini?
          </>
        }
        description="Ringkasan progres belajarmu. Semakin sering diuji, semakin jelas apa yang belum kamu kuasai."
        actions={
          <Link href="/materials/new">
            <Button className="group gap-2">
              <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
              Materi Baru
            </Button>
          </Link>
        }
      />

      {inProgress && (
        <ResumeBanner
          attemptId={inProgress.id}
          title={inProgress.quiz.title}
          deadlineAt={inProgress.deadlineAt.toISOString()}
          questionCount={inProgress.quiz.mcqCount + inProgress.quiz.essayCount}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Target}
          label="Rata-rata nilai"
          value={total > 0 ? average.toFixed(1) : "—"}
          hint={total > 0 ? `Predikat ${gradeLetter(average)} · dari ${total} ujian` : "Belum ada ujian"}
          tone={total > 0 && average >= 80 ? "emerald" : "brand"}
        />
        <StatCard
          icon={TrendingUp}
          label="Nilai tertinggi"
          value={total > 0 ? best.toFixed(1) : "—"}
          hint={best >= 80 ? "Sudah melewati KKM" : "Target: 80"}
          tone="sky"
        />
        <StatCard
          icon={GraduationCap}
          label="Tingkat kelulusan"
          value={total > 0 ? `${passRate.toFixed(0)}%` : "—"}
          hint={`${passedCount} lulus · ${total - passedCount} remedial`}
          tone={passRate >= 70 ? "emerald" : "amber"}
        />
        <StatCard
          icon={Flame}
          label="Streak belajar"
          value={`${profile?.streak ?? 0} hari`}
          hint={`Rekor terpanjang ${profile?.longestStreak ?? 0} hari`}
          tone="rose"
        />
      </div>

      {total > 0 ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Tren nilai</CardTitle>
                <p className="text-muted mt-1 text-sm">{total} ujian terakhir yang kamu selesaikan</p>
              </div>
              <Badge tone={average >= 80 ? "emerald" : "amber"}>
                <Sparkles className="h-3.5 w-3.5" />
                Rata-rata {average.toFixed(1)}
              </Badge>
            </CardHeader>
            <CardContent className="pl-1">
              <ScoreTrendChart data={trend} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Topik yang perlu diperkuat</CardTitle>
              <p className="text-muted mt-1 text-sm">Paling sering muncul sebagai kelemahan</p>
            </CardHeader>
            <CardContent>
              {weakTopics.length > 0 ? (
                <TopicMasteryChart data={weakTopics} />
              ) : (
                <div className="flex h-[200px] flex-col items-center justify-center text-center">
                  <Trophy className="mb-3 h-8 w-8 text-emerald-500" />
                  <p className="text-sm font-medium">Tidak ada titik lemah</p>
                  <p className="text-muted mt-1 text-xs">Semua topik kamu kuasai di atas 70%.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState
            icon={Sparkles}
            title="Mulai dari materi pertamamu"
            description="Tempel catatan atau unggah PDF/DOCX. Dalam hitungan detik, materimu berubah jadi paket soal lengkap dengan timer dan pembahasan."
            action={
              <Link href="/materials/new">
                <Button size="lg" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Tambah materi
                </Button>
              </Link>
            }
          />
        </div>
      )}

      {/* Materi terakhir */}
      {materials.length > 0 && (
        <section className="mt-9">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">Materi terakhir</h2>
              <p className="text-muted text-sm">{materialCount} materi tersimpan</p>
            </div>
            <Link href="/materials">
              <Button variant="ghost" size="sm" className="gap-1.5">
                Lihat semua
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {materials.map((material) => (
              <Link key={material.id} href={`/materials/${material.id}`}>
                <Card hover className="h-full p-5">
                  <div className="flex items-start gap-3.5">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-500/12 text-brand-500">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{material.title}</p>
                      <div className="text-muted mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {material.subject && <span>{material.subject}</span>}
                        <span>{material.wordCount.toLocaleString("id-ID")} kata</span>
                        <span>{material._count.quizzes} ujian</span>
                      </div>
                    </div>
                    <Badge tone="neutral" className="shrink-0">
                      {material.sourceType}
                    </Badge>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Riwayat singkat */}
      {recent.length > 0 && (
        <section className="mt-9">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-display text-lg font-bold">Ujian terakhir</h2>
            <Link href="/history">
              <Button variant="ghost" size="sm" className="gap-1.5">
                Riwayat lengkap
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <Card className="divide-y divide-[var(--border)] overflow-hidden">
            {recent.map((attempt) => (
              <Link
                key={attempt.id}
                href={`/result/${attempt.id}`}
                className="flex items-center gap-4 p-4 transition-colors hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)]"
              >
                <span
                  className={`font-display w-14 shrink-0 text-center text-2xl font-extrabold ${scoreTextClass(attempt.score)}`}
                >
                  {attempt.score.toFixed(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{attempt.quiz.title}</p>
                  <div className="text-muted mt-1 flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(attempt.timeUsedSec)}
                    </span>
                    {attempt.submittedAt && <span>{formatDate(attempt.submittedAt)}</span>}
                  </div>
                </div>
                {attempt.quiz.isRemedial && <Badge tone="violet">Remedial</Badge>}
                <Badge tone={attempt.passed ? "emerald" : "rose"}>
                  {attempt.passed ? "Lulus" : "Belum lulus"}
                </Badge>
              </Link>
            ))}
          </Card>
        </section>
      )}
    </>
  );
}
