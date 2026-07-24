import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Aurora } from "@/components/aurora";
import { MobileNav, Sidebar, type NavUser } from "@/components/shell/nav";
import { PageTransition } from "@/components/shell/page-transition";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, image: true, xp: true, streak: true },
  });

  const user: NavUser = {
    name: profile?.name ?? session.user.name,
    email: profile?.email ?? session.user.email,
    image: profile?.image ?? session.user.image,
    xp: profile?.xp ?? 0,
    streak: profile?.streak ?? 0,
  };

  return (
    <div className="relative min-h-dvh">
      <Aurora />
      <Sidebar user={user} />
      <MobileNav user={user} />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
          <PageTransition>{children}</PageTransition>
        </div>
      </main>
    </div>
  );
}
