import "server-only";

export const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MIN_WORDS = 80;
export const MAX_CHARS = 120_000;

export type ExtractResult = {
  text: string;
  sourceType: "PDF" | "DOCX" | "TEXT";
  fileName: string;
};

export class ExtractError extends Error {}

/** Rapikan teks hasil ekstraksi: hilangkan hyphenation, spasi ganda, dan baris sampah. */
export function normalizeText(raw: string) {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/ /g, " ")
    // gabungkan kata yang terpotong tanda hubung di akhir baris
    .replace(/(\w)-\n(\w)/g, "$1$2")
    // buang nomor halaman yang berdiri sendiri
    .replace(/^\s*\d{1,4}\s*$/gm, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_CHARS);
}

async function extractPdf(buffer: ArrayBuffer): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n\n") : text;
}

async function extractDocx(buffer: ArrayBuffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
  return value;
}

export async function extractFromFile(file: File): Promise<ExtractResult> {
  if (file.size > MAX_FILE_BYTES) {
    throw new ExtractError("Ukuran file melebihi 15 MB.");
  }
  if (file.size === 0) {
    throw new ExtractError("File kosong.");
  }

  const name = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  let text: string;
  let sourceType: ExtractResult["sourceType"];

  try {
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      text = await extractPdf(buffer);
      sourceType = "PDF";
    } else if (
      name.endsWith(".docx") ||
      file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      text = await extractDocx(buffer);
      sourceType = "DOCX";
    } else if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
      text = new TextDecoder().decode(buffer);
      sourceType = "TEXT";
    } else if (name.endsWith(".doc")) {
      throw new ExtractError(
        "Format .doc (Word lama) belum didukung. Simpan ulang sebagai .docx atau PDF.",
      );
    } else {
      throw new ExtractError("Format tidak didukung. Gunakan PDF, DOCX, TXT, atau MD.");
    }
  } catch (error) {
    if (error instanceof ExtractError) throw error;
    throw new ExtractError(
      `Gagal membaca isi file. Pastikan file tidak rusak atau terkunci password. (${(error as Error).message})`,
    );
  }

  const clean = normalizeText(text);
  const words = clean.split(/\s+/).filter(Boolean).length;

  if (words < MIN_WORDS) {
    throw new ExtractError(
      `Teks yang terbaca hanya ${words} kata (minimal ${MIN_WORDS}). Kalau ini PDF hasil scan/foto, teksnya tidak bisa dibaca — gunakan PDF yang bisa di-select teksnya, atau salin-tempel manual.`,
    );
  }

  return { text: clean, sourceType, fileName: file.name };
}
