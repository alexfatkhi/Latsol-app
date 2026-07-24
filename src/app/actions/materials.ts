"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { analyzeMaterial, generateFlashcards } from "@/lib/ai/analyze";
import { extractFromFile, ExtractError, normalizeText, MIN_WORDS } from "@/lib/extract";
import { countWords } from "@/lib/utils";

export type ActionState = { error?: string; ok?: boolean };

const textSchema = z.object({
  title: z.string().trim().max(120).optional(),
  subject: z.string().trim().max(60).optional(),
  content: z.string().trim(),
});

export async function createMaterialAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let materialId: string;

  try {
    const user = await requireUser();

    const file = formData.get("file");
    const parsed = textSchema.safeParse({
      title: (formData.get("title") as string) || undefined,
      subject: (formData.get("subject") as string) || undefined,
      content: (formData.get("content") as string) || "",
    });

    if (!parsed.success) {
      return { error: "Input tidak valid." };
    }

    let content = "";
    let sourceType: "TEXT" | "PDF" | "DOCX" = "TEXT";
    let fileName: string | null = null;

    if (file instanceof File && file.size > 0) {
      const extracted = await extractFromFile(file);
      content = extracted.text;
      sourceType = extracted.sourceType;
      fileName = extracted.fileName;
    } else {
      content = normalizeText(parsed.data.content);
      const words = countWords(content);
      if (words < MIN_WORDS) {
        return {
          error: `Materi terlalu pendek — baru ${words} kata, minimal ${MIN_WORDS} kata agar soal yang dibuat bermutu.`,
        };
      }
    }

    const wordCount = countWords(content);

    // Dua panggilan terpisah supaya flashcard punya jatah token sendiri, tapi
    // dijalankan bersamaan agar waktu tunggunya tetap sama seperti satu panggilan.
    const [analysis, flashcards] = await Promise.all([
      analyzeMaterial(content),
      generateFlashcards(content),
    ]);

    const material = await prisma.material.create({
      data: {
        userId: user.id,
        title: parsed.data.title?.trim() || analysis.title,
        subject: parsed.data.subject?.trim() || analysis.subject,
        content,
        sourceType,
        fileName,
        wordCount,
        summary: analysis.summary,
        keyPoints: analysis.keyPoints,
        topics: analysis.topics,
        flashcards: {
          create: flashcards.map((card) => ({
            userId: user.id,
            front: card.front,
            back: card.back,
            topic: card.topic,
          })),
        },
      },
      select: { id: true },
    });

    materialId = material.id;
  } catch (error) {
    // redirect() dan notFound() bekerja dengan melempar — jangan ditelan di sini.
    unstable_rethrow(error);
    if (error instanceof ExtractError) return { error: error.message };
    console.error("[createMaterial]", error);
    return { error: (error as Error).message || "Gagal memproses materi." };
  }

  revalidatePath("/materials");
  revalidatePath("/dashboard");
  redirect(`/materials/${materialId}`);
}

export async function deleteMaterialAction(materialId: string) {
  const user = await requireUser();

  await prisma.material.deleteMany({
    where: { id: materialId, userId: user.id },
  });

  revalidatePath("/materials");
  revalidatePath("/dashboard");
  redirect("/materials");
}
