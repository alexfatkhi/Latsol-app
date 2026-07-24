"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  FileText,
  Flame,
  Gauge,
  Layers,
  LineChart,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Timer,
  Upload,
  Wand2,
} from "lucide-react";
import { useOpenAtTop, useSmoothAnchors } from "@/lib/use-smooth-anchors";
import { Aurora } from "@/components/aurora";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const FEATURES = [
  {
    icon: FileText,
    title: "Materi dari mana saja",
    body: "Salin-tempel catatan, unggah PDF, atau lempar file DOCX. Teksnya diekstrak rapi, hyphenation dan nomor halaman ikut dibersihkan.",
    tone: "from-violet-500 to-fuchsia-500",
  },
  {
    icon: BrainCircuit,
    title: "Soal menyesuaikan materi",
    body: "Materi 300 kata dapat 5 soal, materi 3.000 kata dapat 30. Jumlahnya dihitung dari isi, bukan tebakan.",
    tone: "from-sky-500 to-cyan-400",
  },
  {
    icon: Timer,
    title: "Ujian dengan timer sungguhan",
    body: "Waktu dihitung dari beban soal, berjalan di sisi server, dan otomatis mengumpulkan saat habis. Refresh tidak mereset apa pun.",
    tone: "from-amber-500 to-orange-500",
  },
  {
    icon: ClipboardList,
    title: "Esai dinilai, bukan dilewati",
    body: "Jawaban esai dibaca AI dengan rubrik: parafrase yang benar tetap dapat nilai penuh, jawaban setengah benar dapat nilai sebagian.",
    tone: "from-emerald-500 to-teal-500",
  },
  {
    icon: Repeat2,
    title: "Remedial yang menajam",
    body: "Nilai di bawah 80 memicu remedial yang soalnya difokuskan ke topik yang tadi kamu jatuh — bukan sekadar mengulang soal lama.",
    tone: "from-rose-500 to-pink-500",
  },
  {
    icon: LineChart,
    title: "Progres yang terbaca",
    body: "Grafik tren nilai, penguasaan per topik, riwayat lengkap, streak harian, XP, dan lencana yang bikin nagih.",
    tone: "from-indigo-500 to-blue-500",
  },
];

const STEPS = [
  {
    icon: Upload,
    title: "Masukkan materi",
    body: "Tempel teks atau unggah PDF/DOCX. AI langsung meringkas, menandai poin kunci, dan menyiapkan flashcard.",
  },
  {
    icon: Wand2,
    title: "Soal disusun",
    body: "Pilihan ganda dan esai dibuat menyebar ke seluruh isi materi, dengan tingkat kesulitan yang kamu pilih.",
  },
  {
    icon: Timer,
    title: "Kerjakan bertimer",
    body: "Palet soal, tandai ragu-ragu, autosave tiap jawaban. Selesai lebih cepat? Kumpulkan kapan saja.",
  },
  {
    icon: Gauge,
    title: "Hasil & pembahasan",
    body: "Nilai keluar seketika lengkap dengan pembahasan tiap soal. Minimal 80 untuk lulus, di bawah itu masuk remedial.",
  },
];

export function Landing() {
  useOpenAtTop();
  useSmoothAnchors();

  return (
    <div className="relative min-h-dvh">
      <Aurora />

      {/* ── Nav ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--bg)_96%,transparent)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
          <nav className="flex items-center gap-6 text-sm text-[var(--fg-muted)]">
            <a href="#fitur" className="transition-colors hover:text-[var(--fg)]">
              Fitur
            </a>
            <a href="#cara-kerja" className="transition-colors hover:text-[var(--fg)]">
              Cara Kerja
            </a>
            <a href="#nilai" className="transition-colors hover:text-[var(--fg)]">
              Penilaian
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link href="/login">
              <Button size="sm" className="gap-1.5">
                Masuk
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="relative mx-auto max-w-6xl px-5 pt-20 pb-28 text-center sm:pt-28">
        <motion.div initial="hidden" animate="show" variants={stagger}>
          <motion.div variants={fadeUp} className="flex justify-center">
            <Badge tone="brand" className="mb-7 px-4 py-1.5 text-[13px]">
              <Sparkles className="h-3.5 w-3.5" />
              Disupport Kimi AI
            </Badge>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="font-display mx-auto max-w-4xl text-5xl leading-[1.05] font-extrabold sm:text-6xl lg:text-7xl"
          >
            Materi apa pun,
            <br />
            jadi <span className="gradient-text">ujian sungguhan</span>.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="text-muted mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-balance"
          >
            Tempel catatanmu atau unggah PDF. Soal pilihan ganda dan esai disusun otomatis,
            menjalankan timernya, menilai jawabanmu, lalu menjelaskan setiap kesalahan —
            sampai kamu benar-benar paham.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" className="w-full gap-2 sm:w-auto">
                Mulai gratis dengan Google
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#cara-kerja" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                Lihat cara kerjanya
              </Button>
            </a>
          </motion.div>

          <motion.p
            variants={fadeUp}
            className="text-muted mt-5 flex items-center justify-center gap-1.5 text-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Materimu tersimpan di akunmu sendiri — tidak dibagikan ke siapa pun.
          </motion.p>
        </motion.div>

        {/* Mock hasil ujian */}
        <motion.div
          initial={{ opacity: 0, y: 48, rotateX: 12 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ delay: 0.35, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-20 max-w-4xl [perspective:1400px]"
        >
          {/* Halo di belakang kartu.
              Dulu ini kotak bergradien dengan `blur-3xl`, dan itulah sumber
              "kotak" yang muncul saat halaman digulir: Chrome membatasi hasil
              sebuah filter pada kotak elemen yang diperlebar sebesar radius
              blur-nya, lalu memotongnya di sana. Kotaknya y 249..670 dengan
              blur 64px, dan potongan lurusnya jatuh tepat di y 734 — sementara
              gradiennya masih pekat di titik itu, jadi batasnya terbaca sebagai
              garis lurus.

              Radial-gradient menghilangkan filter-nya, tapi itu saja belum
              cukup: background tetap hanya digambar di dalam kotak elemen.
              Versi sebelumnya menaruh gradien biru di pusat 80% dengan radius
              42% dan transparan di 70% — artinya warnanya baru habis di 109%
              lebar kotak, sekitar 0.09 alpha masih tersisa saat menabrak tepi
              kanan. Di sanalah ia terpotong lurus. Gradien ungu kiri sama:
              24% - 29% = -5%.

              Jadi aturannya bukan "pakai gradien", melainkan setiap gradien
              harus benar-benar mencapai alpha 0 di dalam kotak:
              pusat +/- (radius x stop) wajib berada di rentang 0..100%.
              Semua nilai di bawah memenuhi itu — yang terjauh menyentuh tepi
              persis saat alpha-nya sudah nol, jadi tidak ada batas yang bisa
              terbaca. Stop tengah di 45% menjaga lengkung pudarnya tetap
              lembut, bukan linear datar. Alpha ditulis eksplisit (`/ 0`) dan
              bukan `transparent` supaya interpolasinya tidak lewat hitam. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-32 -z-10"
            style={{
              backgroundImage: [
                // pusat 27% +/- 27% -> 0..54%   |  38% +/- 38% -> 0..76%
                "radial-gradient(27% 38% at 27% 38%, oklch(0.55 0.24 300 / 0.34), oklch(0.55 0.24 300 / 0.13) 45%, oklch(0.55 0.24 300 / 0) 100%)",
                // pusat 50% +/- 33% -> 17..83%  |  62% +/- 38% -> 24..100%
                "radial-gradient(33% 38% at 50% 62%, oklch(0.62 0.24 340 / 0.28), oklch(0.62 0.24 340 / 0.11) 45%, oklch(0.62 0.24 340 / 0) 100%)",
                // pusat 74% +/- 26% -> 48..100% |  40% +/- 38% -> 2..78%
                "radial-gradient(26% 38% at 74% 40%, oklch(0.66 0.16 230 / 0.30), oklch(0.66 0.16 230 / 0.12) 45%, oklch(0.66 0.16 230 / 0) 100%)",
              ].join(","),
            }}
          />
          <Card className="noise overflow-hidden rounded-4xl p-1.5">
            <div className="rounded-[calc(2rem-6px)] bg-[var(--card-solid)] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div className="text-left">
                    <p className="font-display text-base font-bold">Fotosintesis & Respirasi Sel</p>
                    <p className="text-muted text-xs">18 pilihan ganda · 3 esai · 24 menit</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-display text-4xl font-extrabold text-emerald-500">88.5</p>
                  <p className="text-muted text-xs">KKM 80 · LULUS</p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 text-left sm:grid-cols-3">
                {[
                  { label: "Pilihan Ganda", value: "16/18", tone: "text-sky-500", pct: 89 },
                  { label: "Esai", value: "10/12", tone: "text-violet-500", pct: 83 },
                  { label: "Sisa waktu", value: "6:41", tone: "text-amber-500", pct: 28 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] p-4"
                  >
                    <p className="text-muted text-xs">{stat.label}</p>
                    <p className={`font-display mt-1 text-2xl font-bold ${stat.tone}`}>
                      {stat.value}
                    </p>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_10%,transparent)]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${stat.pct}%` }}
                        transition={{ delay: 1, duration: 1.1, ease: "easeOut" }}
                        className="gradient-brand h-full rounded-full"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/8 p-4 text-left">
                <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <p className="text-muted text-sm leading-relaxed">
                  <span className="font-medium text-[var(--fg)]">Catatan mentor:</span> penguasaanmu
                  di <em>siklus Calvin</em> masih 55%. Baca ulang pembahasan soal 7 dan 12, lalu
                  ambil ujian ulang untuk mengunci pemahamannya.
                </p>
              </div>
            </div>
          </Card>
        </motion.div>
      </section>

      {/* ── Fitur ───────────────────────────────────────────── */}
      <section id="fitur" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <SectionHeading
          eyebrow="Fitur"
          title="Bukan sekadar generator kuis"
          subtitle="Setiap bagian dirancang untuk satu tujuan: memastikan kamu benar-benar menguasai materinya."
        />

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {FEATURES.map((feature) => (
            <motion.div key={feature.title} variants={fadeUp}>
              <Card hover className="h-full p-6">
                <div
                  className={`mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${feature.tone} shadow-lg`}
                >
                  <feature.icon className="h-6 w-6 text-white" strokeWidth={2.1} />
                </div>
                <h3 className="text-base font-semibold">{feature.title}</h3>
                <p className="text-muted mt-2 text-sm leading-relaxed">{feature.body}</p>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Cara kerja ──────────────────────────────────────── */}
      <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <SectionHeading
          eyebrow="Cara Kerja"
          title="Empat langkah, sekali jalan"
          subtitle="Dari materi mentah sampai laporan penguasaan — tanpa menyiapkan apa pun secara manual."
        />

        <div className="relative mt-14">
          <div className="absolute top-14 right-0 left-0 hidden h-px bg-gradient-to-r from-transparent via-brand-500/35 to-transparent lg:block" />
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {STEPS.map((step, i) => (
              <motion.div key={step.title} variants={fadeUp} className="relative">
                <Card hover className="h-full p-6 text-center">
                  <div className="relative mx-auto mb-5 grid h-16 w-16 place-items-center">
                    <div className="gradient-brand absolute inset-0 rounded-3xl opacity-15" />
                    <div className="gradient-brand absolute inset-0 animate-pulse rounded-3xl opacity-10 blur-md" />
                    <step.icon className="relative h-7 w-7 text-brand-500" strokeWidth={2.1} />
                    <span className="gradient-brand absolute -top-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold text-white shadow-md">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold">{step.title}</h3>
                  <p className="text-muted mt-2 text-sm leading-relaxed">{step.body}</p>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Penilaian ───────────────────────────────────────── */}
      <section id="nilai" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
          >
            <Badge tone="rose" className="mb-5">
              <Repeat2 className="h-3.5 w-3.5" />
              Standar kelulusan
            </Badge>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Di bawah <span className="gradient-text">80</span>? Belum lulus.
            </h2>
            <p className="text-muted mt-5 leading-relaxed">
              Standar kelulusannya KKM 80 dari skala 100. Lewat batas itu kamu lulus; di bawahnya
              statusnya remedial. Tapi remedial di sini bukan hukuman — sistem membaca topik
              mana yang membuatmu jatuh, lalu menyusun paket soal baru yang menekan tepat di
              titik lemah itu.
            </p>
            <ul className="mt-7 space-y-3.5">
              {[
                "Pilihan ganda dinilai instan, esai dinilai AI dengan rubrik per poin.",
                "Setiap soal punya pembahasan: kenapa benar, kenapa opsi lain salah.",
                "Peta penguasaan per topik menunjukkan persis di mana bocornya.",
                "Riwayat remedial tercatat rapi, jadi progres perbaikanmu kelihatan.",
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                  <span className="text-muted text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="space-y-4"
          >
            <GradeRow score={92} label="Sangat baik" tone="emerald" status="LULUS" />
            <GradeRow score={80} label="Batas kelulusan" tone="sky" status="LULUS" />
            <GradeRow score={68} label="Perlu perbaikan" tone="amber" status="REMEDIAL" />
            <GradeRow score={41} label="Ulangi dari materi" tone="rose" status="REMEDIAL" />
          </motion.div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pt-10 pb-28">
        <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
          <Card className="noise relative overflow-hidden rounded-4xl p-10 text-center sm:p-16">
            <div className="gradient-brand absolute inset-0 opacity-[0.09]" />
            <div className="absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-brand-500/25 blur-[100px]" />
            <div className="relative">
              <Layers className="mx-auto mb-6 h-11 w-11 text-brand-500" strokeWidth={1.8} />
              <h2 className="font-display text-3xl font-extrabold text-balance sm:text-4xl">
                Berhenti membaca ulang. Mulai diuji.
              </h2>
              <p className="text-muted mx-auto mt-5 max-w-xl leading-relaxed text-balance">
                Membaca ulang terasa produktif tapi menipu. Cara tercepat mengetahui apa yang
                belum kamu kuasai adalah dengan mengujinya.
              </p>
              <Link href="/login" className="mt-9 inline-block">
                <Button size="lg" className="gap-2">
                  Buat ujian pertamamu
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>
      </section>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-7 px-5 py-16">
          <Logo height={132} className="opacity-95" />
          <p className="text-muted text-xs">
            © {new Date().getFullYear()} · Dibuat untuk belajar.
          </p>
        </div>
      </footer>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true }}
      className="mx-auto max-w-2xl text-center"
    >
      <p className="text-sm font-semibold tracking-[0.18em] text-brand-500 uppercase">{eyebrow}</p>
      <h2 className="font-display mt-3 text-3xl font-extrabold text-balance sm:text-4xl">{title}</h2>
      <p className="text-muted mt-4 leading-relaxed text-balance">{subtitle}</p>
    </motion.div>
  );
}

const TONE_MAP = {
  emerald: { bar: "bg-emerald-500", text: "text-emerald-500", badge: "emerald" },
  sky: { bar: "bg-sky-500", text: "text-sky-500", badge: "sky" },
  amber: { bar: "bg-amber-500", text: "text-amber-500", badge: "amber" },
  rose: { bar: "bg-rose-500", text: "text-rose-500", badge: "rose" },
} as const;

function GradeRow({
  score,
  label,
  tone,
  status,
}: {
  score: number;
  label: string;
  tone: keyof typeof TONE_MAP;
  status: string;
}) {
  const t = TONE_MAP[tone];
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className={`font-display w-14 shrink-0 text-3xl font-extrabold ${t.text}`}>{score}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium">{label}</p>
          <Badge tone={t.badge}>{status}</Badge>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--fg)_10%,transparent)]">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: `${score}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={`h-full rounded-full ${t.bar}`}
          />
        </div>
      </div>
    </Card>
  );
}
