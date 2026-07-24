import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Aurora } from "@/components/aurora";

/**
 * Ujian punya layout sendiri tanpa sidebar — mode fokus penuh,
 * supaya tidak ada tautan yang menggoda untuk kabur di tengah ujian.
 */
export default async function ExamLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="relative min-h-dvh">
      <Aurora className="opacity-60" />
      {children}
    </div>
  );
}
