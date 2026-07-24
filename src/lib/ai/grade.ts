import { chatJson, mapWithConcurrency } from "./client";

export type EssayGradeInput = {
  questionId: string;
  prompt: string;
  answerKey: string;
  rubric: string[];
  studentAnswer: string;
  maxPoints: number;
};

export type EssayGradeResult = {
  questionId: string;
  pointsAwarded: number;
  feedback: string;
};

const SYSTEM = `Kamu adalah guru yang menilai jawaban esai siswa dengan adil, konsisten, dan membangun.

Prinsip penilaian:
- Nilai berdasarkan SUBSTANSI, bukan kesamaan kata dengan kunci jawaban.
- Parafrase yang benar tetap mendapat nilai penuh.
- Jawaban yang benar sebagian mendapat nilai sebagian sesuai poin rubrik yang terpenuhi.
- Jawaban kosong, ngawur, atau tidak nyambung dengan pertanyaan mendapat 0.
- Jangan mengurangi nilai hanya karena jawaban singkat, selama semua poin kunci tercakup.
- Umpan balik ditulis dalam Bahasa Indonesia, langsung ke siswa ("Kamu sudah..."), 2-4 kalimat:
  sebutkan apa yang sudah benar, apa yang kurang, dan cara memperbaikinya.

Balas HANYA JSON valid.`;

/** Fallback tanpa AI: kemiripan kata kunci — dipakai kalau AI gagal. */
function heuristicScore(input: EssayGradeInput): EssayGradeResult {
  const answer = input.studentAnswer.toLowerCase();
  if (answer.trim().length < 10) {
    return {
      questionId: input.questionId,
      pointsAwarded: 0,
      feedback: "Jawaban kosong atau terlalu singkat untuk dinilai.",
    };
  }

  const checkpoints = input.rubric.length
    ? input.rubric
    : input.answerKey.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 15);

  if (checkpoints.length === 0) {
    return {
      questionId: input.questionId,
      pointsAwarded: input.maxPoints / 2,
      feedback: "Penilaian otomatis tidak tersedia. Jawaban ditandai untuk ditinjau ulang.",
    };
  }

  let hit = 0;
  for (const point of checkpoints) {
    const keywords = point
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4);
    if (keywords.length === 0) continue;
    const matched = keywords.filter((k) => answer.includes(k)).length;
    if (matched / keywords.length >= 0.4) hit++;
  }

  const ratio = hit / checkpoints.length;
  return {
    questionId: input.questionId,
    pointsAwarded: Math.round(ratio * input.maxPoints * 10) / 10,
    feedback:
      "Dinilai dengan pencocokan kata kunci karena penilai AI sedang tidak tersedia. Bandingkan jawabanmu dengan kunci jawaban di bawah.",
  };
}

export async function gradeEssays(inputs: EssayGradeInput[]): Promise<EssayGradeResult[]> {
  if (inputs.length === 0) return [];

  return mapWithConcurrency(inputs, 3, async (input) => {
    if (input.studentAnswer.trim().length < 5) {
      return {
        questionId: input.questionId,
        pointsAwarded: 0,
        feedback: "Tidak ada jawaban yang diberikan untuk soal ini.",
      };
    }

    try {
      const result = await chatJson<{ score: number; feedback: string }>({
        system: SYSTEM,
        user: `Nilai jawaban esai berikut dengan skala 0 sampai ${input.maxPoints} (boleh desimal 0.5).

PERTANYAAN:
${input.prompt}

KUNCI JAWABAN IDEAL:
${input.answerKey}

RUBRIK — poin yang harus muncul di jawaban siswa:
${input.rubric.length ? input.rubric.map((r, i) => `${i + 1}. ${r}`).join("\n") : "(gunakan kunci jawaban sebagai acuan)"}

JAWABAN SISWA:
"""
${input.studentAnswer.slice(0, 4000)}
"""

Balas JSON: { "score": <angka 0-${input.maxPoints}>, "feedback": "<umpan balik untuk siswa>" }`,
        temperature: 0.1,
        maxTokens: 800,
      });

      const raw = Number(result?.score);
      const score = Number.isFinite(raw)
        ? Math.min(input.maxPoints, Math.max(0, Math.round(raw * 2) / 2))
        : 0;

      return {
        questionId: input.questionId,
        pointsAwarded: score,
        feedback: String(result?.feedback ?? "").trim() || "Tidak ada umpan balik.",
      };
    } catch {
      return heuristicScore(input);
    }
  });
}

/** Rangkuman performa keseluruhan + rekomendasi belajar. */
export async function summarizePerformance(args: {
  score: number;
  passed: boolean;
  passingGrade: number;
  weakTopics: string[];
  strongTopics: string[];
  materialTitle: string;
}): Promise<string> {
  const { score, passed, passingGrade, weakTopics, strongTopics, materialTitle } = args;

  try {
    const result = await chatJson<{ feedback: string }>({
      system:
        "Kamu adalah mentor belajar yang suportif tapi jujur. Sapa siswa dengan \"kamu\", jangan \"Anda\". Balas HANYA JSON valid dalam Bahasa Indonesia.",
      user: `Seorang siswa baru menyelesaikan ujian materi "${materialTitle}".

Nilai: ${score.toFixed(1)} dari 100 (KKM ${passingGrade}) — status: ${passed ? "LULUS" : "BELUM LULUS / REMEDIAL"}
Topik yang masih lemah: ${weakTopics.length ? weakTopics.join(", ") : "tidak ada"}
Topik yang sudah kuat: ${strongTopics.length ? strongTopics.join(", ") : "belum ada"}

Tulis evaluasi personal 3-5 kalimat: apresiasi yang jujur, diagnosis kelemahan utama, dan 2-3 langkah belajar konkret berikutnya.

Balas JSON: { "feedback": "..." }`,
      temperature: 0.6,
      maxTokens: 600,
    });

    return String(result?.feedback ?? "").trim();
  } catch {
    return passed
      ? `Selamat, kamu lulus dengan nilai ${score.toFixed(1)}. Pertahankan dan tetap ulangi materi secara berkala agar tidak mudah lupa.`
      : `Nilaimu ${score.toFixed(1)}, masih di bawah KKM ${passingGrade}. Fokus dulu pada ${
          weakTopics.slice(0, 3).join(", ") || "bagian yang salah"
        }, baca ulang pembahasannya, lalu ambil ujian remedial.`;
  }
}
