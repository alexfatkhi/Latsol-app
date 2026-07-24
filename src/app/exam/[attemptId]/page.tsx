import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExamRunner } from "@/components/exam/exam-runner";

export const metadata: Metadata = { title: "Ujian Berlangsung" };
export const dynamic = "force-dynamic";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await requireUser();
  const { attemptId } = await params;

  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId: user.id },
    include: {
      answers: { select: { questionId: true, selectedIndex: true, essayText: true } },
      quiz: {
        select: {
          title: true,
          durationSec: true,
          mcqCount: true,
          essayCount: true,
          passingGrade: true,
          isRemedial: true,
          material: { select: { id: true, title: true } },
          // Kunci jawaban & pembahasan sengaja TIDAK diambil —
          // supaya tidak pernah sampai ke browser selama ujian berlangsung.
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              order: true,
              type: true,
              prompt: true,
              options: true,
              points: true,
              topic: true,
              difficulty: true,
            },
          },
        },
      },
    },
  });

  if (!attempt) notFound();
  if (attempt.status !== "IN_PROGRESS") redirect(`/result/${attemptId}`);

  const saved = Object.fromEntries(
    attempt.answers.map((answer) => [
      answer.questionId,
      { selectedIndex: answer.selectedIndex, essayText: answer.essayText },
    ]),
  );

  return (
    <ExamRunner
      attemptId={attempt.id}
      title={attempt.quiz.title}
      materialTitle={attempt.quiz.material.title}
      isRemedial={attempt.quiz.isRemedial}
      passingGrade={attempt.quiz.passingGrade}
      deadlineAt={attempt.deadlineAt.toISOString()}
      durationSec={attempt.quiz.durationSec}
      questions={attempt.quiz.questions.map((question) => ({
        id: question.id,
        order: question.order,
        type: question.type,
        prompt: question.prompt,
        options: Array.isArray(question.options) ? (question.options as string[]) : [],
        points: question.points,
        topic: question.topic,
        difficulty: question.difficulty,
      }))}
      savedAnswers={saved}
    />
  );
}
