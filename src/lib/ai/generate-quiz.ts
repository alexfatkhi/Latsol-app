import type { Difficulty } from "@prisma/client";
import { chatJson, mapWithConcurrency } from "./client";
import {
  buildBlueprint,
  chunkMaterial,
  distribute,
  ESSAY_POINTS,
  MCQ_POINTS,
  truncate,
  type Blueprint,
} from "./blueprint";

export type GeneratedQuestion = {
  type: "MCQ" | "ESSAY";
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answerKey?: string;
  rubric?: string[];
  explanation: string;
  topic: string;
  difficulty: Difficulty;
  points: number;
};

const DIFFICULTY_BRIEF: Record<Difficulty, string> = {
  EASY: "Fokus pada ingatan dan pemahaman dasar (C1-C2 Bloom): definisi, fakta, contoh langsung dari materi.",
  MEDIUM:
    "Fokus pada pemahaman dan penerapan (C2-C3 Bloom): menjelaskan hubungan antar konsep, menerapkan pada kasus sederhana.",
  HARD: "Fokus pada analisis dan evaluasi (C4-C5 Bloom): membandingkan, menyimpulkan, mengkritisi, kasus multi-langkah.",
  MIXED:
    "Campurkan tingkat kesulitan: sekitar 30% mudah (C1-C2), 45% sedang (C3), dan 25% sulit (C4-C5).",
};

const SYSTEM_PROMPT = `Kamu adalah seorang guru dan penyusun soal ujian profesional di Indonesia.
Tugasmu membuat soal ujian berkualitas tinggi HANYA dari materi yang diberikan pengguna.

Aturan wajib:
1. Semua soal, jawaban, dan pembahasan HARUS bisa dijawab dan diverifikasi dari materi yang diberikan. Dilarang mengarang fakta di luar materi.
2. Bahasa yang dipakai mengikuti bahasa materi (default Bahasa Indonesia yang baku dan jelas).
3. Pilihan ganda: tepat 4 opsi, hanya SATU yang benar. Pengecoh harus masuk akal dan berhubungan dengan materi — jangan konyol atau jelas-jelas salah.
4. Jangan gunakan opsi seperti "semua benar", "tidak ada yang benar", atau "A dan B benar".
5. Jangan menaruh huruf/nomor ("A.", "1)") di dalam teks opsi. Tulis isinya saja.
6. Panjang keempat opsi harus mirip agar jawaban benar tidak bisa ditebak dari panjangnya.
7. Sebar posisi jawaban benar secara acak dan merata di antara indeks 0-3.
8. Pembahasan ("explanation") wajib menjelaskan MENGAPA jawaban itu benar DAN mengapa yang lain salah, minimal 2 kalimat, merujuk pada isi materi.
9. Soal esai harus terbuka dan menuntut penjelasan (bukan jawaban satu kata), dilengkapi kunci jawaban ideal dan rubrik penilaian berupa poin-poin yang harus muncul di jawaban siswa.
10. Dilarang membuat soal duplikat atau yang menanyakan hal yang sama dengan redaksi berbeda.

Balas HANYA dengan JSON valid, tanpa teks pembuka atau penutup.`;

type BatchResponse = { questions: GeneratedQuestion[] };

function buildUserPrompt(args: {
  chunk: string;
  mcq: number;
  essay: number;
  difficulty: Difficulty;
  subject?: string | null;
  avoid: string[];
  part: number;
  totalParts: number;
}) {
  const { chunk, mcq, essay, difficulty, subject, avoid, part, totalParts } = args;

  const avoidBlock =
    avoid.length > 0
      ? `\n\nSoal-soal berikut SUDAH dibuat pada bagian lain. Buat soal yang benar-benar berbeda dari ini:\n${avoid
          .slice(-25)
          .map((q, i) => `${i + 1}. ${q}`)
          .join("\n")}`
      : "";

  return `${subject ? `Mata pelajaran / topik: ${subject}\n` : ""}Bagian materi ke-${part} dari ${totalParts}.

Tingkat kesulitan: ${difficulty}. ${DIFFICULTY_BRIEF[difficulty]}

Buat TEPAT ${mcq} soal pilihan ganda dan TEPAT ${essay} soal esai dari materi di bawah ini.
Soal harus menyebar merata ke seluruh bagian materi, bukan hanya paragraf pertama.${avoidBlock}

=== MATERI ===
${chunk}
=== AKHIR MATERI ===

Format JSON yang WAJIB diikuti:
{
  "questions": [
    {
      "type": "MCQ",
      "prompt": "kalimat pertanyaan yang jelas dan mandiri",
      "options": ["opsi 1", "opsi 2", "opsi 3", "opsi 4"],
      "correctIndex": 0,
      "explanation": "pembahasan mendalam: kenapa benar dan kenapa opsi lain salah",
      "topic": "sub-topik singkat 1-4 kata",
      "difficulty": "EASY" | "MEDIUM" | "HARD"
    },
    {
      "type": "ESSAY",
      "prompt": "pertanyaan esai yang menuntut penjelasan",
      "answerKey": "jawaban ideal yang lengkap, 3-6 kalimat",
      "rubric": ["poin kunci 1 yang harus ada", "poin kunci 2", "poin kunci 3"],
      "explanation": "penjelasan konsep yang diuji dan cara menjawab dengan baik",
      "topic": "sub-topik singkat 1-4 kata",
      "difficulty": "MEDIUM" | "HARD"
    }
  ]
}`;
}

const VALID_DIFFICULTY: Difficulty[] = ["EASY", "MEDIUM", "HARD"];

function sanitize(raw: GeneratedQuestion[]): GeneratedQuestion[] {
  const out: GeneratedQuestion[] = [];

  for (const q of raw ?? []) {
    const prompt = String(q?.prompt ?? "").trim();
    if (!prompt) continue;

    const difficulty = VALID_DIFFICULTY.includes(q?.difficulty as Difficulty)
      ? (q.difficulty as Difficulty)
      : "MEDIUM";
    const topic = String(q?.topic ?? "Umum").trim().slice(0, 60) || "Umum";
    const explanation = String(q?.explanation ?? "").trim() || "Lihat kembali materi terkait.";

    if (q?.type === "ESSAY") {
      const answerKey = String(q?.answerKey ?? "").trim();
      if (!answerKey) continue;
      out.push({
        type: "ESSAY",
        prompt,
        answerKey,
        rubric: Array.isArray(q?.rubric)
          ? q.rubric.map((r) => String(r).trim()).filter(Boolean).slice(0, 6)
          : [],
        explanation,
        topic,
        difficulty,
        points: ESSAY_POINTS,
      });
      continue;
    }

    // MCQ
    const options = Array.isArray(q?.options)
      ? q.options.map((o) => String(o).replace(/^\s*[A-Da-d][.)]\s*/, "").trim()).filter(Boolean)
      : [];
    if (options.length !== 4) continue;
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) continue;

    const correctIndex = Number(q?.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) continue;

    out.push({
      type: "MCQ",
      prompt,
      options,
      correctIndex,
      explanation,
      topic,
      difficulty,
      points: MCQ_POINTS,
    });
  }

  return out;
}

function dedupe(questions: GeneratedQuestion[]): GeneratedQuestion[] {
  const seen = new Set<string>();
  return questions.filter((q) => {
    const key = q.prompt.toLowerCase().replace(/[^a-z0-9À-ɏ ]/gi, "").replace(/\s+/g, " ").trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Model cenderung menaruh jawaban benar di posisi yang itu-itu saja
 * (uji coba menghasilkan sebaran A/B/C/D = 0/0/3/2). Kita ratakan sendiri:
 * setiap kelompok 4 soal mendapat keempat posisi dalam urutan acak,
 * lalu opsi benar ditukar ke posisi target.
 */
function balanceAnswerPositions(questions: GeneratedQuestion[]): GeneratedQuestion[] {
  const mcqs = questions.filter((q) => q.type === "MCQ");

  const targets: number[] = [];
  while (targets.length < mcqs.length) targets.push(...shuffle([0, 1, 2, 3]));

  mcqs.forEach((question, index) => {
    const from = question.correctIndex;
    const to = targets[index];
    if (from == null || from === to || !question.options) return;

    const options = [...question.options];
    [options[from], options[to]] = [options[to], options[from]];
    question.options = options;
    question.correctIndex = to;
  });

  return questions;
}

/** Pilihan ganda dulu baru esai, sesuai konvensi lembar ujian. */
function orderQuestions(questions: GeneratedQuestion[]) {
  return [
    ...questions.filter((q) => q.type === "MCQ"),
    ...questions.filter((q) => q.type === "ESSAY"),
  ];
}

export async function generateQuiz(args: {
  content: string;
  subject?: string | null;
  difficulty?: Difficulty;
  /** Topik yang perlu ditekankan — dipakai untuk kuis remedial. */
  focusTopics?: string[];
}): Promise<{ questions: GeneratedQuestion[]; blueprint: Blueprint }> {
  const { content, subject, difficulty = "MIXED", focusTopics = [] } = args;

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const blueprint = buildBlueprint(wordCount, difficulty);

  // Satu panggilan model maksimal ~10 MCQ agar jawaban tidak terpotong.
  const parts = Math.max(1, Math.ceil(blueprint.mcqCount / 10));
  const chunks = chunkMaterial(content, parts);
  const mcqPlan = distribute(blueprint.mcqCount, chunks.length);
  const essayPlan = distribute(blueprint.essayCount, chunks.length);

  const focusNote = focusTopics.length
    ? `\n\nPENTING: siswa ini lemah di topik berikut, perbanyak dan pertajam soal di area tersebut: ${focusTopics.join(", ")}.`
    : "";

  const alreadyAsked: string[] = [];

  const batches = await mapWithConcurrency(chunks, 3, async (chunk, index) => {
    const mcq = mcqPlan[index];
    const essay = essayPlan[index];
    if (mcq === 0 && essay === 0) return [] as GeneratedQuestion[];

    const result = await chatJson<BatchResponse>({
      system: SYSTEM_PROMPT,
      user:
        buildUserPrompt({
          chunk: truncate(chunk),
          mcq,
          essay,
          difficulty,
          subject,
          avoid: alreadyAsked,
          part: index + 1,
          totalParts: chunks.length,
        }) + focusNote,
      temperature: 0.6,
      maxTokens: 8000,
    });

    const clean = sanitize(result?.questions ?? []);
    alreadyAsked.push(...clean.map((q) => q.prompt));
    return clean;
  });

  const questions = orderQuestions(balanceAnswerPositions(dedupe(batches.flat())));

  if (questions.length === 0) {
    throw new Error(
      "AI tidak berhasil menyusun soal dari materi ini. Coba materi yang lebih panjang atau lebih terstruktur.",
    );
  }

  return {
    questions,
    blueprint: {
      ...blueprint,
      mcqCount: questions.filter((q) => q.type === "MCQ").length,
      essayCount: questions.filter((q) => q.type === "ESSAY").length,
      totalPoints: questions.reduce((sum, q) => sum + q.points, 0),
    },
  };
}
