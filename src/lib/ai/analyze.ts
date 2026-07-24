import { chatJson } from "./client";
import { truncate } from "./blueprint";

export type MaterialAnalysis = {
  title: string;
  subject: string;
  summary: string;
  keyPoints: string[];
  topics: string[];
};

export type GeneratedFlashcard = { front: string; back: string; topic: string };

const SYSTEM = `Kamu adalah asisten belajar yang ahli meringkas materi pelajaran.
Balas HANYA dengan JSON valid tanpa teks tambahan. Gunakan bahasa yang sama dengan materi (default Bahasa Indonesia).`;

export async function analyzeMaterial(content: string): Promise<MaterialAnalysis> {
  const result = await chatJson<MaterialAnalysis>({
    system: SYSTEM,
    user: `Analisis materi belajar berikut.

=== MATERI ===
${truncate(content, 14_000)}
=== AKHIR MATERI ===

Hasilkan JSON dengan struktur:
{
  "title": "judul materi yang ringkas dan deskriptif, maksimal 8 kata",
  "subject": "mata pelajaran atau bidang ilmu, 1-3 kata",
  "summary": "ringkasan padat 3-5 kalimat yang menangkap inti materi",
  "keyPoints": ["poin penting 1", "poin penting 2", "... 5 sampai 8 poin"],
  "topics": ["sub-topik 1", "... 3 sampai 8 sub-topik utama"]
}`,
    temperature: 0.3,
    maxTokens: 4000,
  });

  return {
    title: String(result?.title ?? "").trim().slice(0, 120) || "Materi Tanpa Judul",
    subject: String(result?.subject ?? "").trim().slice(0, 60) || "Umum",
    summary: String(result?.summary ?? "").trim(),
    keyPoints: Array.isArray(result?.keyPoints)
      ? result.keyPoints.map((k) => String(k).trim()).filter(Boolean).slice(0, 10)
      : [],
    topics: Array.isArray(result?.topics)
      ? result.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
      : [],
  };
}

/**
 * Flashcard dibuat lewat panggilan sendiri, bukan menumpang hasil analisis.
 *
 * Sebelumnya keduanya lahir dari satu respons ber-jatah 4.000 token yang harus
 * dibagi dengan ringkasan, poin penting, dan daftar topik — sisanya untuk
 * flashcard tinggal sedikit, dan modelnya menjawab sependek mungkin. Hasilnya
 * kartu seperti "Pancasila → Pemantap negara Indonesia yang mengatur dasar-dasar
 * negara": secara teknis terisi, tapi tidak mengajari apa pun.
 *
 * Panggilan ini berjalan paralel dengan analyzeMaterial, jadi tidak menambah
 * waktu tunggu saat materi dibuat.
 */
export async function generateFlashcards(content: string): Promise<GeneratedFlashcard[]> {
  const result = await chatJson<{ flashcards: GeneratedFlashcard[] }>({
    system: SYSTEM,
    user: `Buat flashcard belajar dari materi berikut.

=== MATERI ===
${truncate(content, 14_000)}
=== AKHIR MATERI ===

Hasilkan JSON dengan struktur:
{
  "flashcards": [
    { "front": "pertanyaan atau istilah", "back": "jawaban lengkap", "topic": "sub-topik" }
  ]
}

Aturan wajib untuk setiap kartu:
- Buat 10 sampai 16 kartu yang mencakup konsep terpenting di seluruh materi,
  bukan hanya bagian awal.
- "front" harus berupa pertanyaan yang diakhiri tanda tanya, atau satu istilah
  spesifik yang bisa ditanyakan. Jangan memakai judul bagian seperti "Sejarah
  Indonesia sejak masa prasejarah" atau "Perlawanan terhadap penjajahan" —
  tulis "Siapa saja tokoh perlawanan daerah terhadap Belanda?" atau "VOC".
- "back" harus 2 sampai 4 kalimat (kira-kira 30-70 kata) dan berdiri sendiri:
  pembaca yang lupa isi materi harus tetap paham hanya dari kartu itu.
- Jelaskan juga SEBAB, CARA KERJA, atau AKIBATnya — bukan cuma label atau
  definisi satu baris. Sertakan angka, tahun, tokoh, atau istilah kunci bila ada
  di materi.
- Jangan mengulang kata di "front" sebagai isi utama "back". Jawaban seperti
  "Pancasila adalah Pancasila" atau "Sumpah Pemuda adalah peristiwa Sumpah
  Pemuda" tidak diterima.
- Jangan mengarang fakta yang tidak ada di materi.`,
    temperature: 0.3,
    maxTokens: 8000,
  });

  const cards = Array.isArray(result?.flashcards) ? result.flashcards : [];

  return cards
    .map((f) => ({
      front: String(f?.front ?? "").trim(),
      back: String(f?.back ?? "").trim(),
      topic: String(f?.topic ?? "Umum").trim().slice(0, 60),
    }))
    .filter((f) => f.front && f.back)
    // Saringan mutu terakhir: jawaban yang lebih pendek dari pertanyaannya atau
    // di bawah ~8 kata hampir pasti kartu kosong seperti contoh di atas.
    .filter((f) => f.back.length >= 40 && f.back.length > f.front.length)
    .slice(0, 20);
}
