"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { generateFlashcards } from "@/lib/ai/analyze";
import { BOX_INTERVALS, MAX_BOX } from "@/lib/leitner";

export type ReviewResult =
  | { ok: true; box: number; nextReview: string }
  | { ok: false; error: string };

export async function reviewFlashcardAction(input: {
  flashcardId: string;
  remembered: boolean;
}): Promise<ReviewResult> {
  try {
    const user = await requireUser();

    const card = await prisma.flashcard.findFirst({
      where: { id: input.flashcardId, userId: user.id },
      select: { id: true, box: true },
    });
    if (!card) return { ok: false, error: "Kartu tidak ditemukan." };

    const box = input.remembered ? Math.min(MAX_BOX, card.box + 1) : 1;

    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + BOX_INTERVALS[box]);

    await prisma.flashcard.update({
      where: { id: card.id },
      data: { box, nextReview, lastReview: new Date() },
    });

    // Sengaja TIDAK revalidatePath di sini. Aksi ini dipanggil sekali per kartu,
    // jadi satu sesi 15 kartu berarti 15 kali muat ulang halaman penuh — dan
    // urutan kartu ikut berubah di tengah sesi. Deck memakai nilai kembalian di
    // bawah untuk memperbarui tampilannya sendiri; datanya segar lagi saat
    // halaman dibuka berikutnya (halamannya force-dynamic).
    return { ok: true, box, nextReview: nextReview.toISOString() };
  } catch (error) {
    console.error("[reviewFlashcard]", error);
    return { ok: false, error: "Gagal menyimpan. Coba lagi." };
  }
}

export type RegenerateResult = { ok: true; count: number } | { ok: false; error: string };

/**
 * Membuat ulang seluruh flashcard sebuah materi.
 * Dibutuhkan karena materi yang sudah terlanjur dibuat menyimpan kartu hasil
 * prompt lama yang jawabannya satu baris — memperbaiki prompt saja tidak
 * menyentuh kartu yang sudah ada di database.
 */
export async function regenerateFlashcardsAction(materialId: string): Promise<RegenerateResult> {
  try {
    const user = await requireUser();

    const material = await prisma.material.findFirst({
      where: { id: materialId, userId: user.id },
      select: { id: true, content: true },
    });
    if (!material) return { ok: false, error: "Materi tidak ditemukan." };

    const cards = await generateFlashcards(material.content);
    if (cards.length === 0) {
      return { ok: false, error: "AI tidak menghasilkan kartu yang layak. Coba lagi." };
    }

    // Progres Leitner kartu lama ikut terhapus — kartunya memang diganti baru,
    // jadi level hafalannya tidak lagi mewakili apa pun.
    await prisma.$transaction([
      prisma.flashcard.deleteMany({ where: { materialId: material.id, userId: user.id } }),
      prisma.flashcard.createMany({
        data: cards.map((card) => ({
          materialId: material.id,
          userId: user.id,
          front: card.front,
          back: card.back,
          topic: card.topic,
        })),
      }),
    ]);

    revalidatePath(`/materials/${material.id}`);
    return { ok: true, count: cards.length };
  } catch (error) {
    console.error("[regenerateFlashcards]", error);
    return { ok: false, error: (error as Error).message || "Gagal membuat ulang flashcard." };
  }
}
