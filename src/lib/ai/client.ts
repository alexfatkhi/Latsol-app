import OpenAI from "openai";

/**
 * Kimi (Moonshot AI) berbicara protokol yang kompatibel dengan OpenAI,
 * jadi kita pakai SDK resmi OpenAI dengan baseURL yang diarahkan ke Kimi.
 */
export const ai = new OpenAI({
  apiKey: process.env.KIMI_API_KEY ?? "",
  baseURL: process.env.KIMI_BASE_URL ?? "https://api.moonshot.ai/v1",
  timeout: 300_000,
  maxRetries: 2,
  // SDK v4 memakai node-fetch yang kerap memutus koneksi ("Premature close")
  // saat model butuh waktu lama sebelum mulai mengirim isi respons.
  // fetch bawaan Node (undici) menangani ini dengan benar.
  fetch: globalThis.fetch as unknown as typeof fetch,
});

/**
 * Default: moonshot-v1-128k.
 * Model seri baru (kimi-k2.5 / k2.6 / k3) adalah reasoning model — jauh lebih
 * lambat (puluhan detik per panggilan) dan hanya menerima temperature = 1.
 * Keduanya tetap didukung lewat env, lihat penanganan fallback di bawah.
 */
export const AI_MODEL = process.env.KIMI_MODEL ?? "moonshot-v1-128k";

export class AIError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "AIError";
  }
}

/** Buang pagar ```json dan ambil objek/array JSON pertama yang valid. */
function extractJson(raw: string): string {
  let text = raw.trim();

  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) text = fence[1].trim();

  const firstBrace = text.indexOf("{");
  const firstBracket = text.indexOf("[");
  const start =
    firstBrace === -1
      ? firstBracket
      : firstBracket === -1
        ? firstBrace
        : Math.min(firstBrace, firstBracket);

  if (start === -1) return text;

  const opener = text[start];
  const closer = opener === "{" ? "}" : "]";

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === opener) depth++;
    else if (ch === closer) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }

  // JSON terpotong — kembalikan apa adanya, biar parser yang mengeluh.
  return text.slice(start);
}

type ChatOptions = {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
};

/** Panggil model dan pastikan hasilnya JSON yang ter-parse. */
export async function chatJson<T>({
  system,
  user,
  temperature = 0.4,
  maxTokens = 8000,
}: ChatOptions): Promise<T> {
  if (!process.env.KIMI_API_KEY) {
    throw new AIError(
      "KIMI_API_KEY belum diisi. Tambahkan di file .env lalu restart server.",
    );
  }

  let lastError: unknown;
  let effectiveTemperature = temperature;
  let effectiveMaxTokens = maxTokens;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.chat.completions.create({
        model: AI_MODEL,
        temperature: effectiveTemperature,
        max_tokens: effectiveMaxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      });

      const content = response.choices[0]?.message?.content ?? "";

      if (!content.trim()) {
        // Reasoning model kehabisan jatah token untuk berpikir sebelum
        // sempat menulis jawaban — beri ruang lebih lalu ulangi.
        effectiveMaxTokens = Math.min(32_000, effectiveMaxTokens * 2);
        throw new AIError("Model mengembalikan respons kosong.");
      }

      return JSON.parse(extractJson(content)) as T;
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      const message = (error as Error)?.message ?? "";

      // Seri kimi-k2.5 ke atas hanya menerima temperature = 1.
      if (message.includes("temperature") && effectiveTemperature !== 1) {
        effectiveTemperature = 1;
        continue;
      }

      // 4xx selain rate-limit tidak akan membaik kalau diulang.
      if (status && status >= 400 && status < 500 && status !== 429) break;

      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }

  const status = (lastError as { status?: number })?.status;
  if (status === 401) {
    throw new AIError("API key Kimi ditolak (401). Cek KIMI_API_KEY di .env.");
  }
  if (status === 429) {
    throw new AIError("Kuota / rate limit Kimi tercapai. Coba lagi sebentar lagi.");
  }
  throw new AIError(
    `Gagal memanggil AI: ${(lastError as Error)?.message ?? "unknown error"}`,
    lastError,
  );
}

/** Jalankan promise berbatch supaya tidak menghantam rate limit. */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index], index);
    }
  });

  await Promise.all(workers);
  return results;
}
