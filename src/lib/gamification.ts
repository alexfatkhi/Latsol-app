import { prisma } from "@/lib/prisma";

export type AchievementDef = {
  code: string;
  name: string;
  description: string;
  icon: string;
  tone: "amber" | "violet" | "emerald" | "sky" | "rose";
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    code: "FIRST_STEP",
    name: "Langkah Pertama",
    description: "Menyelesaikan ujian pertamamu",
    icon: "Footprints",
    tone: "sky",
  },
  {
    code: "FIRST_PASS",
    name: "Lulus Perdana",
    description: "Lulus ujian untuk pertama kali",
    icon: "BadgeCheck",
    tone: "emerald",
  },
  {
    code: "PERFECT",
    name: "Sempurna",
    description: "Meraih nilai 100",
    icon: "Crown",
    tone: "amber",
  },
  {
    code: "SHARPSHOOTER",
    name: "Penembak Jitu",
    description: "Semua pilihan ganda benar dalam satu ujian",
    icon: "Target",
    tone: "violet",
  },
  {
    code: "COMEBACK",
    name: "Bangkit Kembali",
    description: "Lulus di ujian remedial setelah sebelumnya gagal",
    icon: "TrendingUp",
    tone: "rose",
  },
  {
    code: "SPEEDRUN",
    name: "Kilat",
    description: "Lulus dengan sisa waktu lebih dari separuh",
    icon: "Zap",
    tone: "amber",
  },
  {
    code: "STREAK_3",
    name: "Konsisten",
    description: "Belajar 3 hari berturut-turut",
    icon: "Flame",
    tone: "rose",
  },
  {
    code: "STREAK_7",
    name: "Tak Terhentikan",
    description: "Belajar 7 hari berturut-turut",
    icon: "Flame",
    tone: "amber",
  },
  {
    code: "SCHOLAR",
    name: "Kutu Buku",
    description: "Mengunggah 10 materi belajar",
    icon: "Library",
    tone: "violet",
  },
  {
    code: "VETERAN",
    name: "Veteran Ujian",
    description: "Menyelesaikan 25 ujian",
    icon: "Medal",
    tone: "emerald",
  },
];

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((a) => [a.code, a]));

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Hitung XP dari hasil ujian. Nilai tinggi & soal banyak = XP lebih besar. */
export function calculateXp(args: {
  score: number;
  passed: boolean;
  questionCount: number;
  isRemedial: boolean;
}) {
  const { score, passed, questionCount, isRemedial } = args;
  const base = Math.round(score * 0.6);
  const volume = questionCount * 2;
  const passBonus = passed ? 40 : 0;
  const excellenceBonus = score >= 95 ? 30 : score >= 90 ? 15 : 0;
  const remedialFactor = isRemedial ? 0.7 : 1; // remedial tetap dihargai, tapi lebih kecil
  return Math.max(5, Math.round((base + volume + passBonus + excellenceBonus) * remedialFactor));
}

/** Perbarui streak harian: naik kalau kemarin belajar, reset kalau bolong. */
export async function updateStreak(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { streak: true, longestStreak: true, lastStudyDate: true },
  });
  if (!user) return { streak: 0, longestStreak: 0 };

  const today = startOfDay(new Date());
  const last = user.lastStudyDate ? startOfDay(user.lastStudyDate) : null;

  let streak = user.streak;

  if (!last) {
    streak = 1;
  } else {
    const diffDays = Math.round((today.getTime() - last.getTime()) / 86_400_000);
    if (diffDays === 0) {
      streak = Math.max(1, streak); // sudah belajar hari ini
    } else if (diffDays === 1) {
      streak += 1;
    } else {
      streak = 1;
    }
  }

  const longestStreak = Math.max(user.longestStreak, streak);

  await prisma.user.update({
    where: { id: userId },
    data: { streak, longestStreak, lastStudyDate: new Date() },
  });

  return { streak, longestStreak };
}

/** Cek semua kondisi lencana, simpan yang baru terbuka, kembalikan yang baru saja diraih. */
export async function unlockAchievements(args: {
  userId: string;
  score: number;
  passed: boolean;
  isRemedial: boolean;
  allMcqCorrect: boolean;
  timeUsedRatio: number;
  streak: number;
}): Promise<AchievementDef[]> {
  const { userId, score, passed, isRemedial, allMcqCorrect, timeUsedRatio, streak } = args;

  const [attemptCount, materialCount, passedCount, existing] = await Promise.all([
    prisma.attempt.count({ where: { userId, status: "GRADED" } }),
    prisma.material.count({ where: { userId } }),
    prisma.attempt.count({ where: { userId, status: "GRADED", passed: true } }),
    prisma.achievement.findMany({ where: { userId }, select: { code: true } }),
  ]);

  const owned = new Set(existing.map((a) => a.code));
  const earned: string[] = [];

  const award = (code: string, condition: boolean) => {
    if (condition && !owned.has(code)) earned.push(code);
  };

  award("FIRST_STEP", attemptCount >= 1);
  award("FIRST_PASS", passed && passedCount >= 1);
  award("PERFECT", score >= 99.5);
  award("SHARPSHOOTER", allMcqCorrect);
  award("COMEBACK", passed && isRemedial);
  award("SPEEDRUN", passed && timeUsedRatio <= 0.5);
  award("STREAK_3", streak >= 3);
  award("STREAK_7", streak >= 7);
  award("SCHOLAR", materialCount >= 10);
  award("VETERAN", attemptCount >= 25);

  if (earned.length === 0) return [];

  await prisma.achievement.createMany({
    data: earned.map((code) => ({ userId, code })),
    skipDuplicates: true,
  });

  return earned.map((code) => ACHIEVEMENT_MAP.get(code)!).filter(Boolean);
}
