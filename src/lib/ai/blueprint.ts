import type { Difficulty } from "@prisma/client";

export const MCQ_POINTS = 1;
export const ESSAY_POINTS = 4;
export const PASSING_GRADE = 80;

export type Blueprint = {
  mcqCount: number;
  essayCount: number;
  durationSec: number;
  totalPoints: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Jumlah soal mengikuti banyaknya materi.
 * ~1 pilihan ganda tiap 100 kata, ~1 esai tiap 600 kata.
 */
export function buildBlueprint(wordCount: number, difficulty: Difficulty = "MIXED"): Blueprint {
  const mcqCount = clamp(Math.ceil(wordCount / 100), 5, 40);
  const essayCount = clamp(Math.ceil(wordCount / 600), 2, 10);

  // Soal sulit butuh waktu berpikir lebih lama.
  const paceFactor = difficulty === "HARD" ? 1.25 : difficulty === "EASY" ? 0.85 : 1;

  const durationSec = Math.round((mcqCount * 60 + essayCount * 300) * paceFactor);

  return {
    mcqCount,
    essayCount,
    durationSec,
    totalPoints: mcqCount * MCQ_POINTS + essayCount * ESSAY_POINTS,
  };
}

/**
 * Materi panjang dipecah agar soal menyebar rata ke seluruh isi,
 * bukan menumpuk di paragraf awal saja.
 */
export function chunkMaterial(content: string, targetChunks: number): string[] {
  const clean = content.replace(/\r\n/g, "\n").trim();
  if (targetChunks <= 1) return [clean];

  const paragraphs = clean.split(/\n{2,}/).filter((p) => p.trim().length > 0);
  const source = paragraphs.length >= targetChunks ? paragraphs : clean.split(/(?<=[.!?])\s+/);

  const perChunk = Math.ceil(source.length / targetChunks);
  const chunks: string[] = [];

  for (let i = 0; i < source.length; i += perChunk) {
    const chunk = source.slice(i, i + perChunk).join("\n\n").trim();
    if (chunk) chunks.push(chunk);
  }

  return chunks.length ? chunks : [clean];
}

/** Bagi N soal ke K chunk seadil mungkin. */
export function distribute(total: number, buckets: number): number[] {
  const base = Math.floor(total / buckets);
  const remainder = total % buckets;
  return Array.from({ length: buckets }, (_, i) => base + (i < remainder ? 1 : 0));
}

/** Batas aman konteks per panggilan model. */
export const MAX_CHARS_PER_CALL = 12_000;

export function truncate(text: string, max = MAX_CHARS_PER_CALL) {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n\n[...materi dipotong...]`;
}
