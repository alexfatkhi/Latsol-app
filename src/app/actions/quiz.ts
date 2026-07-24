"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Difficulty } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { generateQuiz } from "@/lib/ai/generate-quiz";
import { gradeEssays, summarizePerformance, type EssayGradeInput } from "@/lib/ai/grade";
import { PASSING_GRADE } from "@/lib/ai/blueprint";
import { calculateXp, unlockAchievements, updateStreak } from "@/lib/gamification";

export type QuizActionState = { error?: string };

const DIFFICULTIES: Difficulty[] = ["EASY", "MEDIUM", "HARD", "MIXED"];

/**
 * Susun kuis baru dari materi lalu langsung buka sesi ujiannya.
 * Kalau `parentAttemptId` diisi, kuis dibuat sebagai remedial yang
 * menajamkan topik-topik yang sebelumnya lemah.
 */
export async function startExamAction(
  _prev: QuizActionState,
  formData: FormData,
): Promise<QuizActionState> {
  let attemptId: string;

  try {
    const user = await requireUser();

    const materialId = String(formData.get("materialId") ?? "");
    const rawDifficulty = String(formData.get("difficulty") ?? "MIXED") as Difficulty;
    const difficulty = DIFFICULTIES.includes(rawDifficulty) ? rawDifficulty : "MIXED";
    const parentAttemptId = String(formData.get("parentAttemptId") ?? "") || null;

    const material = await prisma.material.findFirst({
      where: { id: materialId, userId: user.id },
    });
    if (!material) return { error: "Materi tidak ditemukan." };

    let focusTopics: string[] = [];
    let parentQuizId: string | null = null;

    if (parentAttemptId) {
      const parent = await prisma.attempt.findFirst({
        where: { id: parentAttemptId, userId: user.id },
        select: { weakTopics: true, quizId: true },
      });
      if (parent) {
        parentQuizId = parent.quizId;
        focusTopics = Array.isArray(parent.weakTopics) ? (parent.weakTopics as string[]) : [];
      }
    }

    const { questions, blueprint } = await generateQuiz({
      content: material.content,
      subject: material.subject,
      difficulty,
      focusTopics,
    });

    const isRemedial = Boolean(parentQuizId);
    const remedialCount = isRemedial
      ? await prisma.quiz.count({ where: { materialId: material.id, isRemedial: true } })
      : 0;

    const quiz = await prisma.quiz.create({
      data: {
        materialId: material.id,
        userId: user.id,
        title: isRemedial
          ? `Remedial ${remedialCount + 1} — ${material.title}`
          : `Ujian — ${material.title}`,
        difficulty,
        durationSec: blueprint.durationSec,
        mcqCount: blueprint.mcqCount,
        essayCount: blueprint.essayCount,
        totalPoints: blueprint.totalPoints,
        passingGrade: PASSING_GRADE,
        isRemedial,
        parentQuizId,
        questions: {
          create: questions.map((q, index) => ({
            order: index + 1,
            type: q.type,
            prompt: q.prompt,
            options: q.options ?? undefined,
            correctIndex: q.correctIndex ?? null,
            answerKey: q.answerKey ?? null,
            rubric: q.rubric ?? undefined,
            explanation: q.explanation,
            topic: q.topic,
            difficulty: q.difficulty,
            points: q.points,
          })),
        },
      },
      select: { id: true, durationSec: true, totalPoints: true },
    });

    const attempt = await prisma.attempt.create({
      data: {
        quizId: quiz.id,
        userId: user.id,
        deadlineAt: new Date(Date.now() + quiz.durationSec * 1000),
        maxScore: quiz.totalPoints,
      },
      select: { id: true },
    });

    attemptId = attempt.id;
  } catch (error) {
    // redirect() dan notFound() bekerja dengan melempar — jangan ditelan di sini.
    unstable_rethrow(error);
    console.error("[startExam]", error);
    return { error: (error as Error).message || "Gagal menyusun soal." };
  }

  redirect(`/exam/${attemptId}`);
}

/** Autosave jawaban selama ujian berlangsung. */
export async function saveAnswerAction(input: {
  attemptId: string;
  questionId: string;
  selectedIndex?: number | null;
  essayText?: string | null;
}) {
  const user = await requireUser();

  const attempt = await prisma.attempt.findFirst({
    where: { id: input.attemptId, userId: user.id, status: "IN_PROGRESS" },
    select: { id: true, deadlineAt: true },
  });
  if (!attempt) return { ok: false as const };

  // Lewat batas waktu: tolak perubahan, biar tidak bisa curang.
  if (attempt.deadlineAt.getTime() < Date.now() - 5000) {
    return { ok: false as const, expired: true as const };
  }

  await prisma.answer.upsert({
    where: {
      attemptId_questionId: { attemptId: input.attemptId, questionId: input.questionId },
    },
    create: {
      attemptId: input.attemptId,
      questionId: input.questionId,
      selectedIndex: input.selectedIndex ?? null,
      essayText: input.essayText ?? null,
    },
    update: {
      selectedIndex: input.selectedIndex ?? undefined,
      essayText: input.essayText ?? undefined,
    },
  });

  return { ok: true as const };
}

/** Kumpulkan ujian, nilai otomatis (PG + esai via AI), lalu buka halaman hasil. */
export async function submitAttemptAction(attemptId: string) {
  const user = await requireUser();

  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId: user.id },
    include: {
      answers: true,
      quiz: {
        include: {
          questions: { orderBy: { order: "asc" } },
          material: { select: { title: true } },
        },
      },
    },
  });

  if (!attempt) throw new Error("Sesi ujian tidak ditemukan.");
  if (attempt.status !== "IN_PROGRESS") redirect(`/result/${attemptId}`);

  const { quiz } = attempt;
  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  // ── 1. Nilai pilihan ganda (instan) ────────────────────────
  let mcqPoints = 0;
  let mcqMax = 0;
  let allMcqCorrect = true;

  const mcqUpdates: { questionId: string; isCorrect: boolean; pointsAwarded: number }[] = [];

  for (const q of quiz.questions) {
    if (q.type !== "MCQ") continue;
    mcqMax += q.points;
    const answer = answerMap.get(q.id);
    const isCorrect = answer?.selectedIndex != null && answer.selectedIndex === q.correctIndex;
    if (isCorrect) mcqPoints += q.points;
    else allMcqCorrect = false;
    mcqUpdates.push({ questionId: q.id, isCorrect, pointsAwarded: isCorrect ? q.points : 0 });
  }

  // ── 2. Nilai esai via AI ───────────────────────────────────
  const essayInputs: EssayGradeInput[] = quiz.questions
    .filter((q) => q.type === "ESSAY")
    .map((q) => ({
      questionId: q.id,
      prompt: q.prompt,
      answerKey: q.answerKey ?? "",
      rubric: Array.isArray(q.rubric) ? (q.rubric as string[]) : [],
      studentAnswer: answerMap.get(q.id)?.essayText ?? "",
      maxPoints: q.points,
    }));

  const essayResults = await gradeEssays(essayInputs);
  const essayMax = essayInputs.reduce((sum, e) => sum + e.maxPoints, 0);
  const essayPoints = essayResults.reduce((sum, r) => sum + r.pointsAwarded, 0);

  // ── 3. Skor akhir ──────────────────────────────────────────
  const maxScore = mcqMax + essayMax;
  const rawScore = mcqPoints + essayPoints;
  const score = maxScore > 0 ? (rawScore / maxScore) * 100 : 0;
  const passed = score >= quiz.passingGrade;

  // ── 4. Analisis per topik ──────────────────────────────────
  const pointsByTopic = new Map<string, { earned: number; max: number }>();
  const gradeByQuestion = new Map<string, number>([
    ...mcqUpdates.map((u) => [u.questionId, u.pointsAwarded] as [string, number]),
    ...essayResults.map((r) => [r.questionId, r.pointsAwarded] as [string, number]),
  ]);

  for (const q of quiz.questions) {
    const topic = q.topic || "Umum";
    const bucket = pointsByTopic.get(topic) ?? { earned: 0, max: 0 };
    bucket.earned += gradeByQuestion.get(q.id) ?? 0;
    bucket.max += q.points;
    pointsByTopic.set(topic, bucket);
  }

  const topicStats = [...pointsByTopic.entries()].map(([topic, v]) => ({
    topic,
    mastery: v.max > 0 ? (v.earned / v.max) * 100 : 0,
  }));

  const weakTopics = topicStats
    .filter((t) => t.mastery < 70)
    .sort((a, b) => a.mastery - b.mastery)
    .map((t) => t.topic);
  const strongTopics = topicStats
    .filter((t) => t.mastery >= 85)
    .map((t) => t.topic);

  // ── 5. Evaluasi naratif dari AI ────────────────────────────
  const aiFeedback = await summarizePerformance({
    score,
    passed,
    passingGrade: quiz.passingGrade,
    weakTopics,
    strongTopics,
    materialTitle: quiz.material.title,
  });

  const timeUsedSec = Math.max(
    0,
    Math.min(quiz.durationSec, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000)),
  );

  // ── 6. Simpan semuanya ─────────────────────────────────────
  await prisma.$transaction([
    ...mcqUpdates.map((u) =>
      prisma.answer.upsert({
        where: { attemptId_questionId: { attemptId, questionId: u.questionId } },
        create: {
          attemptId,
          questionId: u.questionId,
          isCorrect: u.isCorrect,
          pointsAwarded: u.pointsAwarded,
        },
        update: { isCorrect: u.isCorrect, pointsAwarded: u.pointsAwarded },
      }),
    ),
    ...essayResults.map((r) =>
      prisma.answer.upsert({
        where: { attemptId_questionId: { attemptId, questionId: r.questionId } },
        create: {
          attemptId,
          questionId: r.questionId,
          pointsAwarded: r.pointsAwarded,
          feedback: r.feedback,
          isCorrect: null,
        },
        update: { pointsAwarded: r.pointsAwarded, feedback: r.feedback },
      }),
    ),
    prisma.attempt.update({
      where: { id: attemptId },
      data: {
        status: "GRADED",
        submittedAt: new Date(),
        timeUsedSec,
        rawScore,
        maxScore,
        score,
        mcqScore: mcqMax > 0 ? (mcqPoints / mcqMax) * 100 : 0,
        essayScore: essayMax > 0 ? (essayPoints / essayMax) * 100 : 0,
        passed,
        aiFeedback,
        weakTopics,
      },
    }),
  ]);

  // ── 7. Gamifikasi ──────────────────────────────────────────
  const { streak } = await updateStreak(user.id);
  const xp = calculateXp({
    score,
    passed,
    questionCount: quiz.questions.length,
    isRemedial: quiz.isRemedial,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { xp: { increment: xp } },
  });

  await unlockAchievements({
    userId: user.id,
    score,
    passed,
    isRemedial: quiz.isRemedial,
    allMcqCorrect: allMcqCorrect && mcqMax > 0,
    timeUsedRatio: quiz.durationSec > 0 ? timeUsedSec / quiz.durationSec : 1,
    streak,
  });

  revalidatePath("/dashboard");
  revalidatePath("/history");
  redirect(`/result/${attemptId}`);
}

/** Buang sesi ujian yang belum dikerjakan. */
export async function abandonAttemptAction(attemptId: string) {
  const user = await requireUser();
  await prisma.attempt.deleteMany({
    where: { id: attemptId, userId: user.id, status: "IN_PROGRESS" },
  });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
