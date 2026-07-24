import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  ListChecks,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatDuration, gradeLetter, scoreTone } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { TopicMasteryChart } from "@/components/charts/lazy";
import { ResultHero } from "@/components/result/result-hero";
import { QuestionReview } from "@/components/result/question-review";
import { StartExamPanel } from "@/components/materials/start-exam-panel";
import { PrintButton } from "@/components/result/print-button";

export const metadata: Metadata = { title: "Hasil Ujian" };
export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await requireUser();
  const { attemptId } = await params;

  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId: user.id },
    include: {
      answers: true,
      quiz: {
        include: {
          questions: { orderBy: { order: "asc" } },
          material: { select: { id: true, title: true, wordCount: true } },
        },
      },
    },
  });

  if (!attempt) notFound();
  if (attempt.status === "IN_PROGRESS") redirect(`/exam/${attemptId}`);

  const { quiz } = attempt;
  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const mcqQuestions = quiz.questions.filter((q) => q.type === "MCQ");
  const essayQuestions = quiz.questions.filter((q) => q.type === "ESSAY");
  const mcqCorrect = mcqQuestions.filter((q) => answerMap.get(q.id)?.isCorrect).length;
  const essayPoints = essayQuestions.reduce(
    (sum, q) => sum + (answerMap.get(q.id)?.pointsAwarded ?? 0),
    0,
  );
  const essayMax = essayQuestions.reduce((sum, q) => sum + q.points, 0);

  // Penguasaan per topik
  const byTopic = new Map<string, { earned: number; max: number }>();
  for (const question of quiz.questions) {
    const topic = question.topic || "Umum";
    const bucket = byTopic.get(topic) ?? { earned: 0, max: 0 };
    bucket.earned += answerMap.get(question.id)?.pointsAwarded ?? 0;
    bucket.max += question.points;
    byTopic.set(topic, bucket);
  }
  const topicData = [...byTopic.entries()]
    .map(([topic, v]) => ({ topic, mastery: v.max > 0 ? (v.earned / v.max) * 100 : 0 }))
    .sort((a, b) => a.mastery - b.mastery);

  const weakTopics = Array.isArray(attempt.weakTopics) ? (attempt.weakTopics as string[]) : [];
  const timeLeft = Math.max(0, quiz.durationSec - attempt.timeUsedSec);

  const reviewItems = quiz.questions.map((question) => {
    const answer = answerMap.get(question.id);
    return {
      id: question.id,
      order: question.order,
      type: question.type,
      prompt: question.prompt,
      options: Array.isArray(question.options) ? (question.options as string[]) : [],
      correctIndex: question.correctIndex,
      answerKey: question.answerKey,
      rubric: Array.isArray(question.rubric) ? (question.rubric as string[]) : [],
      explanation: question.explanation,
      topic: question.topic,
      points: question.points,
      selectedIndex: answer?.selectedIndex ?? null,
      essayText: answer?.essayText ?? null,
      isCorrect: answer?.isCorrect ?? null,
      pointsAwarded: answer?.pointsAwarded ?? 0,
      feedback: answer?.feedback ?? null,
    };
  });

  return (
    <>
      <Link
        href="/history"
        className="text-muted no-print mb-5 inline-flex items-center gap-1.5 text-sm transition-colors hover:text-[var(--fg)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke riwayat
      </Link>

      <ResultHero passed={attempt.passed} score={attempt.score} passingGrade={quiz.passingGrade} />

      {/* Ringkasan nilai */}
      <Card className="noise mb-6 overflow-hidden">
        <div className="grid gap-8 p-7 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex justify-center">
            <ScoreRing
              score={attempt.score}
              tone={scoreTone(attempt.score)}
              label={`Predikat ${gradeLetter(attempt.score)}`}
            />
          </div>

          <div>
            <div className="mb-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={attempt.passed ? "emerald" : "rose"}>
                  {attempt.passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {attempt.passed ? "LULUS" : "BELUM LULUS"}
                </Badge>
                {quiz.isRemedial && <Badge tone="violet">Remedial</Badge>}
                <Badge tone="neutral">KKM {quiz.passingGrade}</Badge>
              </div>
              <h2 className="font-display mt-3 text-xl font-bold">{quiz.title}</h2>
              <p className="text-muted mt-1 text-sm">
                {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "—"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat
                icon={ListChecks}
                label="Pilihan ganda"
                value={`${mcqCorrect}/${mcqQuestions.length}`}
                hint={`${attempt.mcqScore.toFixed(0)}% benar`}
              />
              <MiniStat
                icon={BookOpen}
                label="Esai"
                value={`${essayPoints.toFixed(1)}/${essayMax}`}
                hint={`${attempt.essayScore.toFixed(0)}% poin`}
              />
              <MiniStat
                icon={Target}
                label="Total poin"
                value={`${attempt.rawScore.toFixed(1)}`}
                hint={`dari ${attempt.maxScore.toFixed(0)} poin`}
              />
              <MiniStat
                icon={Clock}
                label="Waktu terpakai"
                value={formatDuration(attempt.timeUsedSec)}
                hint={`sisa ${formatDuration(timeLeft)}`}
              />
            </div>
          </div>
        </div>

        {attempt.aiFeedback && (
          <div className="border-t border-[var(--border)] bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] p-7">
            <div className="flex gap-3.5">
              <div className="gradient-brand grid h-9 w-9 shrink-0 place-items-center rounded-2xl">
                <Sparkles className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">Catatan dari mentor AI</p>
                <p className="text-muted mt-1.5 text-sm leading-relaxed">{attempt.aiFeedback}</p>
              </div>
            </div>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="stagger-list space-y-6 lg:col-span-2">
          {/* Peta penguasaan */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-[18px] w-[18px] text-brand-500" />
                Penguasaan per topik
              </CardTitle>
              <p className="text-muted text-sm">
                Diurutkan dari yang paling lemah. Di bawah 70% berarti perlu dibaca ulang.
              </p>
            </CardHeader>
            <CardContent>
              <TopicMasteryChart data={topicData} />
            </CardContent>
          </Card>

          {/* Pembahasan */}
          <Card>
            <CardHeader>
              <CardTitle>Pembahasan lengkap</CardTitle>
              <p className="text-muted text-sm">
                Setiap soal, jawabanmu, kunci jawabannya, dan alasannya.
              </p>
            </CardHeader>
            <CardContent>
              <QuestionReview items={reviewItems} />
            </CardContent>
          </Card>
        </div>

        {/* Panel aksi */}
        <div className="no-print space-y-4 lg:sticky lg:top-6 lg:self-start">
          {!attempt.passed ? (
            <StartExamPanel
              materialId={quiz.material.id}
              wordCount={quiz.material.wordCount}
              parentAttemptId={attempt.id}
              weakTopics={weakTopics}
            />
          ) : (
            <Card className="border-emerald-500/35 bg-emerald-500/5 p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold">Selamat, kamu lulus!</h3>
                  <p className="text-muted text-xs">Nilaimu sudah melewati KKM</p>
                </div>
              </div>
              <p className="text-muted text-sm leading-relaxed">
                Mau menguji lagi dengan tingkat kesulitan berbeda? Soal disusun ulang dari nol
                setiap kali kamu mulai, jadi tidak akan sama persis.
              </p>
              <Link href={`/materials/${quiz.material.id}`} className="mt-4 block">
                <Button variant="secondary" className="w-full gap-2">
                  <BookOpen className="h-4 w-4" />
                  Ke halaman materi
                </Button>
              </Link>
            </Card>
          )}

          <Card className="p-5">
            <h3 className="text-sm font-semibold">Langkah lanjutan</h3>
            <div className="mt-3.5 space-y-2">
              <Link href={`/materials/${quiz.material.id}`} className="block">
                <Button variant="secondary" size="sm" className="w-full justify-start gap-2">
                  <BookOpen className="h-4 w-4" />
                  Baca ulang materi & flashcard
                </Button>
              </Link>
              <Link href="/history" className="block">
                <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                  <ListChecks className="h-4 w-4" />
                  Lihat semua riwayat
                </Button>
              </Link>
              <PrintButton />
            </div>
          </Card>

          {weakTopics.length > 0 && (
            <Card className="border-amber-500/30 bg-amber-500/5 p-5">
              <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                Fokus perbaikanmu
              </h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {weakTopics.map((topic) => (
                  <Badge key={topic} tone="amber">
                    {topic}
                  </Badge>
                ))}
              </div>
              <p className="text-muted mt-3 text-xs leading-relaxed">
                Baca ulang bagian ini di materi, lalu ambil ujian remedial. Soalnya akan
                difokuskan ke topik-topik tersebut.
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] p-3.5">
      <div className="text-muted flex items-center gap-1.5 text-[11px]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="font-display mt-1.5 text-xl font-bold">{value}</p>
      <p className="text-muted mt-0.5 text-[11px]">{hint}</p>
    </div>
  );
}
