# Latsol — Materi apa pun, jadi ujian sungguhan

**Latsol** — dari *latihan soal*.

Aplikasi belajar berbasis AI. Kamu memasukkan materi (salin-tempel, PDF, atau DOCX), AI menyusun
soal pilihan ganda dan esai, kamu mengerjakannya dengan timer, lalu nilai keluar lengkap dengan
pembahasan. Nilai di bawah **80 = belum lulus / remedial**, dan soal remedialnya difokuskan ke
topik yang bikin kamu jatuh.

Dibangun dengan **Next.js 15 · React 19 · PostgreSQL · Prisma · Auth.js (Google) · Tailwind v4 ·
Kimi AI (Moonshot)**.

---

## Menjalankan

### 1. Prasyarat

- Node.js 20+
- PostgreSQL 14+ yang sedang berjalan

### 2. Pasang dependensi

```bash
npm install
```

### 3. Siapkan `.env`

Salin `.env.example` menjadi `.env`, lalu isi:

```env
DATABASE_URL="postgresql://USER@localhost:5432/cerdaz?schema=public"

AUTH_SECRET="..."            # openssl rand -base64 32
AUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST="true"

AUTH_GOOGLE_ID=""            # dari Google Cloud Console
AUTH_GOOGLE_SECRET=""

KIMI_API_KEY="sk-..."
KIMI_BASE_URL="https://api.moonshot.ai/v1"
KIMI_MODEL="moonshot-v1-128k"
```

### 4. Siapkan database

```bash
createdb cerdaz
npx prisma db push
```

### 5. Jalankan

```bash
npm run dev
```

Buka http://localhost:3000

---

## Mengaktifkan login Google

1. Buka [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. **Create Credentials → OAuth client ID → Web application**
3. Pada **Authorized redirect URIs**, tambahkan:
   - `http://localhost:3000/api/auth/callback/google`
   - (saat deploy) `https://domainmu.com/api/auth/callback/google`
4. Salin Client ID & Client Secret ke `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET`
5. Restart server

> **Selama itu belum diisi**, halaman `/login` menampilkan tombol **"Masuk sebagai Pelajar Demo"**
> yang membuat sesi tanpa Google. Pintasan ini hanya hidup saat `NODE_ENV !== "production"`,
> jadi tidak akan ikut aktif di deployment.

---

## Cara kerjanya

### Jumlah soal mengikuti banyaknya materi

| Panjang materi | Pilihan ganda | Esai | Durasi |
| -------------- | ------------- | ---- | ------ |
| ± 500 kata     | 5             | 2    | 15 m   |
| ± 1.500 kata   | 15            | 3    | 30 m   |
| ± 3.000 kata   | 30            | 5    | 55 m   |

Rumusnya: 1 pilihan ganda tiap 100 kata (5–40 soal), 1 esai tiap 600 kata (2–10 soal).
Durasi = 60 detik per pilihan ganda + 300 detik per esai, disesuaikan tingkat kesulitan.
Bobot: pilihan ganda 1 poin, esai 4 poin, dinormalkan ke skala 100.

### Penilaian

- **Pilihan ganda** — dicocokkan langsung, instan.
- **Esai** — dinilai AI memakai rubrik per poin. Parafrase yang benar tetap dapat nilai penuh;
  jawaban benar sebagian dapat nilai sebagian. Kalau AI gagal dipanggil, sistem jatuh ke
  penilaian kecocokan kata kunci dan menandainya di umpan balik — nilai tidak pernah hilang.
- **KKM 80.** Di bawah itu statusnya remedial, dan tombol remedial menyusun paket soal baru yang
  menekan topik dengan penguasaan < 70%.

### Yang menjaga integritas ujian

- Timer dihitung dari `deadlineAt` di database, bukan dari jam browser — refresh tidak meresetnya.
- Kunci jawaban, pembahasan, dan rubrik **tidak pernah dikirim ke browser** selama ujian
  berlangsung (query di `src/app/exam/[attemptId]/page.tsx` sengaja tidak mengambil kolom itu).
- Jawaban yang masuk setelah lewat batas waktu ditolak server.
- Setiap jawaban disimpan otomatis, jadi tab tertutup pun progres tidak hilang.

---

## Fitur

- Input materi: salin-tempel, PDF, DOCX, TXT, MD (maks. 15 MB)
- Ringkasan, poin kunci, dan sub-topik otomatis
- Flashcard otomatis dengan pengulangan berjarak (Leitner)
- Ujian bertimer: palet soal, tandai ragu-ragu, autosave, pintasan keyboard, auto-submit
- Hasil: cincin nilai, rincian PG vs esai, peta penguasaan per topik, evaluasi naratif AI
- Pembahasan per soal + kunci jawaban + rubrik + umpan balik esai, bisa difilter
- Remedial adaptif berbasis topik lemah
- Dasbor: tren nilai, tingkat kelulusan, statistik, materi & ujian terakhir
- Riwayat lengkap dengan filter lulus/remedial
- Gamifikasi: XP, level, streak harian, 10 lencana
- Tema gelap/terang, desain responsif, siap cetak ke PDF

---

## Struktur

```
src/
├── app/
│   ├── (app)/            # halaman dengan sidebar: dasbor, materi, riwayat, pencapaian, hasil
│   ├── exam/             # layout fokus penuh tanpa sidebar
│   ├── actions/          # server actions: materi, kuis, flashcard
│   ├── api/auth/         # Auth.js
│   └── api/dev-login/    # pintasan demo, mati di produksi
├── components/
│   ├── ui/               # primitif: button, card, badge, field, score-ring, …
│   ├── exam/             # runner ujian
│   ├── result/           # hero hasil, pembahasan
│   ├── materials/        # form materi, panel ujian, flashcard
│   ├── charts/           # tren nilai, penguasaan topik
│   └── marketing/        # landing page
└── lib/
    ├── ai/               # client Kimi, blueprint, generate-quiz, analyze, grade
    ├── auth.ts, prisma.ts, extract.ts, gamification.ts, utils.ts
```

---

## Catatan tentang model AI

Default memakai `moonshot-v1-128k`. Model seri baru (`kimi-k2.5`, `kimi-k2.6`, `kimi-k3`) adalah
*reasoning model*: hanya menerima `temperature: 1` dan butuh puluhan detik per panggilan, sehingga
terlalu lambat untuk membuat puluhan soal sekaligus. Keduanya tetap didukung — ganti `KIMI_MODEL`
saja, `src/lib/ai/client.ts` sudah menangani penyesuaian temperature dan token secara otomatis.

Untuk melihat model apa saja yang tersedia untuk key kamu:

```bash
curl https://api.moonshot.ai/v1/models -H "Authorization: Bearer $KIMI_API_KEY"
```

## Perintah

```bash
npm run dev        # jalankan mode pengembangan
npm run build      # build produksi
npm start          # jalankan hasil build
npm run db:push    # terapkan skema ke database
npm run db:studio  # buka Prisma Studio
```
