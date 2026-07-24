import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Pintu masuk akun demo.
 *
 * Google OAuth butuh kredensial dari Google Cloud Console. Selama kredensial
 * itu belum diisi, rute ini memungkinkan mencoba seluruh alur aplikasi.
 *
 * Aktif otomatis saat `npm run dev`. Untuk menjalankan build produksi di mesin
 * sendiri (`npm start`), nyalakan lewat ALLOW_DEMO_LOGIN="true" di .env —
 * berkas itu tidak pernah ikut ter-commit, jadi di server sungguhan rute ini
 * tetap mati kecuali kamu sendiri yang menyalakannya.
 */
// Bukan export: berkas route hanya boleh mengekspor handler HTTP.
const demoLoginEnabled =
  process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_LOGIN === "true";

export async function GET() {
  if (!demoLoginEnabled) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const user = await prisma.user.upsert({
    where: { email: "demo@latsol.local" },
    update: {},
    create: {
      email: "demo@latsol.local",
      name: "Pelajar Demo",
    },
  });

  const sessionToken = randomUUID();
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: { sessionToken, userId: user.id, expires },
  });

  const store = await cookies();
  store.set("authjs.session-token", sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires,
  });

  return NextResponse.redirect(new URL("/dashboard", process.env.AUTH_URL ?? "http://localhost:3000"));
}
