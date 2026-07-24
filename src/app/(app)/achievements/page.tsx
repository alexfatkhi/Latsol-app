import type { Metadata } from "next";
import {
  BadgeCheck,
  Crown,
  Flame,
  Footprints,
  Library,
  Lock,
  Medal,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACHIEVEMENTS } from "@/lib/gamification";
import { cn, formatDate, levelFromXp } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Pencapaian" };
export const dynamic = "force-dynamic";

const ICON_MAP: Record<string, React.ElementType> = {
  Footprints,
  BadgeCheck,
  Crown,
  Target,
  TrendingUp,
  Zap,
  Flame,
  Library,
  Medal,
};

const TONE_CLASS = {
  amber: "from-amber-400 to-orange-500 shadow-amber-500/30",
  violet: "from-violet-500 to-purple-600 shadow-violet-500/30",
  emerald: "from-emerald-400 to-teal-500 shadow-emerald-500/30",
  sky: "from-sky-400 to-cyan-500 shadow-sky-500/30",
  rose: "from-rose-400 to-pink-500 shadow-rose-500/30",
} as const;

export default async function AchievementsPage() {
  const user = await requireUser();

  const [profile, unlocked] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { xp: true, streak: true, longestStreak: true },
    }),
    prisma.achievement.findMany({
      where: { userId: user.id },
      select: { code: true, unlockedAt: true },
    }),
  ]);

  const unlockedMap = new Map(unlocked.map((a) => [a.code, a.unlockedAt]));
  const xp = profile?.xp ?? 0;
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(xp);
  const pct = Math.round((xpIntoLevel / xpForNextLevel) * 100);

  return (
    <>
      <PageHeader
        eyebrow="Gamifikasi"
        title="Pencapaianmu"
        description="Kumpulkan XP dari setiap ujian, jaga streak harian, dan buka semua lencana."
      />

      {/* Kartu level */}
      <Card className="noise relative mb-6 overflow-hidden p-7">
        <div className="gradient-brand absolute inset-0 opacity-[0.07]" />
        <div className="absolute -top-20 -right-10 h-56 w-56 rounded-full bg-brand-500/25 blur-[80px]" />

        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative grid h-24 w-24 shrink-0 place-items-center">
            <div className="gradient-brand absolute inset-0 rounded-3xl opacity-90 shadow-xl shadow-brand-600/30" />
            <div className="relative text-center text-white">
              <p className="text-[10px] font-semibold tracking-wider uppercase opacity-90">Level</p>
              <p className="font-display text-3xl leading-none font-extrabold">{level}</p>
            </div>
          </div>

          <div className="w-full flex-1 text-center sm:text-left">
            <h2 className="font-display text-xl font-bold">
              {xp.toLocaleString("id-ID")} XP terkumpul
            </h2>
            <p className="text-muted mt-1 text-sm">
              Butuh {(xpForNextLevel - xpIntoLevel).toLocaleString("id-ID")} XP lagi untuk naik ke
              level {level + 1}.
            </p>
            <div className="mt-4">
              <div className="text-muted mb-1.5 flex justify-between text-xs">
                <span>Level {level}</span>
                <span>
                  {xpIntoLevel}/{xpForNextLevel} XP
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_10%,transparent)]">
                <div
                  className="gradient-brand h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Zap} label="Total XP" value={xp.toLocaleString("id-ID")} tone="brand" />
        <StatCard
          icon={Flame}
          label="Streak saat ini"
          value={`${profile?.streak ?? 0} hari`}
          hint={`Rekor ${profile?.longestStreak ?? 0} hari`}
          tone="rose"
        />
        <StatCard
          icon={Trophy}
          label="Lencana terbuka"
          value={`${unlocked.length}/${ACHIEVEMENTS.length}`}
          hint={`${Math.round((unlocked.length / ACHIEVEMENTS.length) * 100)}% terkumpul`}
          tone="amber"
        />
      </div>

      <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold">
        <Star className="h-5 w-5 text-amber-500" />
        Koleksi lencana
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((achievement) => {
          const unlockedAt = unlockedMap.get(achievement.code);
          const isUnlocked = Boolean(unlockedAt);
          const Icon = ICON_MAP[achievement.icon] ?? Sparkles;

          return (
            <Card
              key={achievement.code}
              hover={isUnlocked}
              className={cn("relative overflow-hidden p-5", !isUnlocked && "opacity-60")}
            >
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    "grid h-14 w-14 shrink-0 place-items-center rounded-2xl",
                    isUnlocked
                      ? `bg-gradient-to-br shadow-lg ${TONE_CLASS[achievement.tone]}`
                      : "border border-dashed border-[var(--border-strong)]",
                  )}
                >
                  {isUnlocked ? (
                    <Icon className="h-7 w-7 text-white" strokeWidth={2} />
                  ) : (
                    <Lock className="text-muted h-5 w-5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold">{achievement.name}</h3>
                    {isUnlocked && <Badge tone="emerald">✓</Badge>}
                  </div>
                  <p className="text-muted mt-1 text-xs leading-relaxed">
                    {achievement.description}
                  </p>
                  {unlockedAt && (
                    <p className="mt-2 text-[11px] font-medium text-emerald-500">
                      Terbuka {formatDate(unlockedAt)}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
