"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, RotateCcw, Sparkles, Wand2, X } from "lucide-react";
import { regenerateFlashcardsAction, reviewFlashcardAction } from "@/app/actions/flashcards";
import { MASTERED_BOX, MAX_BOX } from "@/lib/leitner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export type FlashcardItem = {
  id: string;
  front: string;
  back: string;
  topic: string | null;
  box: number;
};

/** Level hafalan kartu — inilah yang membuat "Sudah hafal" terlihat membekas. */
function BoxMeter({ box }: { box: number }) {
  return (
    <span className="flex items-center gap-1" title={`Level hafalan ${box} dari ${MAX_BOX}`}>
      {Array.from({ length: MAX_BOX }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-4 rounded-full transition-colors duration-300",
            i < box
              ? box >= MASTERED_BOX
                ? "bg-emerald-500"
                : "bg-brand-500"
              : "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)]",
          )}
        />
      ))}
    </span>
  );
}

export function FlashcardDeck({
  cards,
  materialId,
}: {
  cards: FlashcardItem[];
  materialId: string;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  // Level tiap kartu disalin ke state supaya hasil klik langsung terlihat tanpa
  // menunggu halaman dimuat ulang.
  const [boxes, setBoxes] = useState<Record<string, number>>(() =>
    Object.fromEntries(cards.map((c) => [c.id, c.box])),
  );
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const card = cards[index];
  const done = index >= cards.length;
  const mastered = cards.filter((c) => (boxes[c.id] ?? c.box) >= MASTERED_BOX).length;

  async function advance(remembered: boolean) {
    if (!card) return;
    const current = card;
    const previousBox = boxes[current.id] ?? current.box;
    const optimisticBox = remembered ? Math.min(MAX_BOX, previousBox + 1) : 1;

    setError(null);
    if (remembered) setKnown((prev) => new Set(prev).add(current.id));
    setBoxes((prev) => ({ ...prev, [current.id]: optimisticBox }));
    setFlipped(false);
    setIndex((i) => i + 1);

    const result = await reviewFlashcardAction({
      flashcardId: current.id,
      remembered,
    });

    // Kalau penyimpanan gagal, kembalikan tampilan ke keadaan sebenarnya —
    // sebelumnya kegagalan ditelan diam-diam sehingga level di layar naik
    // padahal di database tidak berubah.
    if (!result.ok) {
      setError(result.error);
      setBoxes((prev) => ({ ...prev, [current.id]: previousBox }));
      if (remembered) {
        setKnown((prev) => {
          const next = new Set(prev);
          next.delete(current.id);
          return next;
        });
      }
      return;
    }

    setBoxes((prev) => ({ ...prev, [current.id]: result.box }));
  }

  function restart() {
    setIndex(0);
    setFlipped(false);
    setKnown(new Set());
    setError(null);
  }

  async function regenerate() {
    setRegenerating(true);
    setError(null);
    const result = await regenerateFlashcardsAction(materialId);
    setRegenerating(false);
    if (!result.ok) setError(result.error);
    // Saat berhasil, revalidatePath di server mengirim kartu baru ke halaman ini.
  }

  const regenerateButton = (
    <Button
      variant="ghost"
      size="sm"
      onClick={regenerate}
      loading={regenerating}
      className="gap-2 text-xs"
    >
      {!regenerating && <Wand2 className="h-3.5 w-3.5" />}
      {regenerating ? "Menyusun ulang kartu…" : "Buat ulang kartu dengan AI"}
    </Button>
  );

  if (cards.length === 0) return null;

  if (done) {
    const pct = Math.round((known.size / cards.length) * 100);
    return (
      <div className="surface flex flex-col items-center rounded-3xl px-6 py-12 text-center">
        <div className="mb-5 grid h-16 w-16 place-items-center rounded-3xl bg-emerald-500/15">
          <Sparkles className="h-7 w-7 text-emerald-500" />
        </div>
        <h3 className="font-display text-lg font-bold">Sesi flashcard selesai</h3>
        <p className="text-muted mt-2 text-sm">
          Kamu ingat <span className="font-semibold text-emerald-500">{known.size}</span> dari{" "}
          {cards.length} kartu ({pct}%).
        </p>
        <p className="text-muted mt-1 text-sm">
          Total dikuasai:{" "}
          <span className="font-semibold text-emerald-500">
            {mastered}/{cards.length}
          </span>{" "}
          kartu — tersimpan dan dipakai untuk menentukan urutan sesi berikutnya.
        </p>
        {error && <ErrorLine message={error} />}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={restart} variant="secondary" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Ulangi dari awal
          </Button>
          {regenerateButton}
        </div>
      </div>
    );
  }

  const currentBox = boxes[card.id] ?? card.box;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-muted text-xs tabular-nums">
            Kartu {index + 1} / {cards.length}
          </span>
          {card.topic && <Badge tone="neutral">{card.topic}</Badge>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-muted text-xs">
            Dikuasai <span className="font-semibold text-emerald-500">{mastered}</span>/
            {cards.length}
          </span>
          <BoxMeter box={currentBox} />
        </div>
      </div>

      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]">
        <motion.div
          className="gradient-brand h-full rounded-full"
          animate={{ width: `${(index / cards.length) * 100}%` }}
          transition={{ duration: 0.35 }}
        />
      </div>

      {/* Kartu.
          Kedua sisi ditumpuk lewat grid (bukan absolute) supaya tinggi kartu
          mengikuti sisi yang paling panjang. Versi sebelumnya mengunci tinggi di
          h-64 dengan kedua sisi absolute, jadi jawaban yang lebih dari beberapa
          baris terpotong tanpa tanda apa pun — dan isinya berada di dalam
          <button>, yang praktis tidak bisa di-scroll. */}
      <div className="[perspective:1600px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={card.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.22 }}
          >
            <motion.button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="grid w-full [transform-style:preserve-3d] [&>*]:[grid-area:1/1]"
            >
              {/* Depan */}
              <span className="surface flex min-h-64 flex-col items-center justify-center rounded-3xl p-7 text-center [backface-visibility:hidden]">
                <span className="text-muted mb-3 text-[11px] font-semibold tracking-[0.16em] uppercase">
                  Pertanyaan
                </span>
                <span className="text-lg leading-relaxed font-medium text-balance">
                  {card.front}
                </span>
                <span className="text-muted mt-5 text-xs">Klik untuk melihat jawaban</span>
              </span>

              {/* Belakang */}
              <span className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-brand-500/35 bg-brand-500/10 p-7 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <span className="mb-3 text-[11px] font-semibold tracking-[0.16em] text-brand-500 uppercase">
                  Jawaban
                </span>
                {/* Jawaban kini 2-4 kalimat, jadi rata kiri lebih enak dibaca
                    daripada rata tengah. */}
                <span className="max-w-prose text-left text-base leading-relaxed whitespace-pre-line">
                  {card.back}
                </span>
              </span>
            </motion.button>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          onClick={() => advance(false)}
          className={cn("gap-2 border-rose-500/35 text-rose-500 hover:bg-rose-500/10")}
        >
          <X className="h-4 w-4" />
          Belum hafal
        </Button>
        <Button variant="success" size="lg" onClick={() => advance(true)} className="gap-2">
          <Check className="h-4 w-4" />
          Sudah hafal
        </Button>
      </div>

      {error ? (
        <ErrorLine message={error} />
      ) : (
        <p className="text-muted mt-3 text-center text-xs">
          Level hafalan tersimpan otomatis. Kartu di level rendah muncul lebih dulu di sesi
          berikutnya.
        </p>
      )}

      <div className="mt-2 flex justify-center">{regenerateButton}</div>
    </div>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-rose-500">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}
