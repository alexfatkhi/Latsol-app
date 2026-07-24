"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Trophy,
  X,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { cn, initials, levelFromXp } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dasbor", icon: LayoutDashboard },
  { href: "/materials", label: "Materi", icon: BookOpen },
  { href: "/history", label: "Riwayat", icon: History },
  { href: "/achievements", label: "Pencapaian", icon: Trophy },
];

export type NavUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  xp: number;
  streak: number;
};

/**
 * Halaman dirender di server, jadi selalu ada jeda antara klik dan halaman
 * baru muncul. Tanpa penanda, jeda itu terasa seperti tombol yang tidak
 * bereaksi. useLinkStatus memberi tahu kita persis kapan navigasi tertunda.
 */
function LinkSpinner({ icon: Icon, active }: { icon: React.ElementType; active: boolean }) {
  const { pending } = useLinkStatus();

  if (pending) {
    return <Loader2 className="relative h-[18px] w-[18px] animate-spin text-brand-500" />;
  }
  return (
    <Icon
      className={cn("relative h-[18px] w-[18px]", active && "text-brand-500")}
      strokeWidth={2.1}
    />
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors active:scale-[0.98]",
              active
                ? "text-[var(--fg)]"
                : "text-[var(--fg-muted)] hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-[var(--fg)]",
            )}
          >
            {/* Dulu memakai motion.span layoutId. Diganti elemen biasa agar
                framer-motion tidak ikut terbawa ke bundel awal setiap halaman. */}
            {active && (
              <span className="absolute inset-0 rounded-xl border border-brand-500/25 bg-brand-500/12" />
            )}
            <LinkSpinner icon={item.icon} active={active} />
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard({ user }: { user: NavUser }) {
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(user.xp);
  const pct = Math.round((xpIntoLevel / xpForNextLevel) * 100);

  return (
    <div className="surface rounded-2xl p-3.5">
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt=""
              className="h-10 w-10 rounded-full ring-2 ring-brand-500/40"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="gradient-brand grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white">
              {initials(user.name)}
            </div>
          )}
          <span className="gradient-brand absolute -right-1 -bottom-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-[var(--bg)]">
            {level}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.name ?? "Pelajar"}</p>
          <p className="text-muted truncate text-xs">{user.email}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="text-muted mb-1.5 flex justify-between text-[11px]">
          <span>Level {level}</span>
          <span>
            {xpIntoLevel}/{xpForNextLevel} XP
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_10%,transparent)]">
          <div className="gradient-brand h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <button
        type="button"
        onClick={() => void signOut({ callbackUrl: "/" })}
        className="text-muted mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] py-2 text-xs transition-colors hover:border-rose-500/40 hover:text-rose-500"
      >
        <LogOut className="h-3.5 w-3.5" />
        Keluar
      </button>
    </div>
  );
}

export function Sidebar({ user }: { user: NavUser }) {
  return (
    // Latar dibuat pekat, bukan backdrop-blur: sidebar setinggi layar penuh
    // adalah elemen ber-backdrop-filter termahal di aplikasi ini.
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[var(--border)] bg-[color-mix(in_oklab,var(--bg)_97%,transparent)] px-4 py-5 lg:flex">
      <Link href="/materials/new" className="mt-1 mb-6">
        <Button className="group w-full gap-2">
          <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          Materi Baru
        </Button>
      </Link>

      <NavLinks />

      <div className="mt-auto space-y-3 pt-6">
        {user.streak > 0 && (
          <div className="flex items-center justify-between rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5">
            <span className="text-xs font-medium text-amber-600 dark:text-amber-300">
              🔥 Streak {user.streak} hari
            </span>
          </div>
        )}
        <div className="flex items-center justify-between px-1">
          <span className="text-muted text-xs">Tema</span>
          <ThemeToggle />
        </div>
        <UserCard user={user} />
      </div>
    </aside>
  );
}

export function MobileNav({ user }: { user: NavUser }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[var(--border)] glass px-4 lg:hidden">
        <Link href="/dashboard" className="text-sm font-semibold tracking-tight">
          Dasbor
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* Animasi laci memakai CSS murni, bukan framer-motion — pustaka itu
          dulu ikut terbawa ke bundel awal setiap halaman aplikasi. */}
      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            className="animate-fade-in fixed inset-0 z-50 bg-black/55 backdrop-blur-sm lg:hidden"
          />
          <div className="animate-slide-in-right fixed inset-y-0 right-0 z-50 flex w-[19rem] flex-col border-l border-[var(--border)] bg-[var(--bg)] px-4 py-5 lg:hidden">
            <div className="mb-7 flex items-center justify-end">
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Tutup">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <Link href="/materials/new" onClick={() => setOpen(false)} className="mb-6">
              <Button className="group w-full gap-2">
                <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                Materi Baru
              </Button>
            </Link>

            <NavLinks onNavigate={() => setOpen(false)} />

            <div className="mt-auto pt-6">
              <UserCard user={user} />
            </div>
          </div>
        </>
      )}
    </>
  );
}
