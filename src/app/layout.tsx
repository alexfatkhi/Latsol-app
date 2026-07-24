import type { Metadata, Viewport } from "next";
import { Inter, Outfit, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Latsol — Belajar, Diuji, Lulus.",
    template: "%s · Latsol",
  },
  description:
    "Ubah materi apa pun — teks, PDF, atau DOCX — menjadi ujian sungguhan lengkap dengan timer, penilaian otomatis, pembahasan mendalam, dan remedial adaptif.",
  keywords: ["belajar", "kuis", "ujian", "AI", "pdf", "docx", "remedial", "flashcard"],
  openGraph: {
    title: "Latsol — Belajar, Diuji, Lulus.",
    description: "Materi jadi ujian dalam hitungan detik. Dinilai AI, lengkap dengan pembahasan.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b12" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${inter.variable} ${outfit.variable} ${jetbrains.variable}`}>
        <ThemeProvider>
          {children}
          <Toaster
            position="top-center"
            richColors
            closeButton
            toastOptions={{
              style: {
                background: "var(--card-solid)",
                border: "1px solid var(--border)",
                color: "var(--fg)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
