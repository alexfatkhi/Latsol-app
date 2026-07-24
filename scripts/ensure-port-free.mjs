import { createServer } from "node:net";

/**
 * Menolak menjalankan server kedua di port yang sama.
 *
 * Tanpa pengaman ini, `next dev` yang gagal mengikat port TETAP menulis ulang
 * folder .next milik server yang sedang berjalan. Akibatnya server pertama
 * kehilangan berkas-berkasnya dan menjawab HTTP 400/500 untuk semua aset —
 * gejalanya muncul sebagai "Loading chunk ... failed" di browser, yang sama
 * sekali tidak menunjuk ke penyebab sebenarnya.
 */
const port = Number(process.env.PORT ?? 3000);

const inUse = await new Promise((resolve) => {
  const probe = createServer();
  probe.once("error", (error) => resolve(error.code === "EADDRINUSE"));
  probe.once("listening", () => probe.close(() => resolve(false)));
  probe.listen(port, "0.0.0.0");
});

if (inUse) {
  const red = (s) => `\x1b[31m${s}\x1b[0m`;
  const bold = (s) => `\x1b[1m${s}\x1b[0m`;
  const dim = (s) => `\x1b[2m${s}\x1b[0m`;

  console.error(`
${red("✗")} ${bold(`Port ${port} sudah dipakai server lain.`)}

  Menjalankan server kedua akan menimpa folder ${bold(".next")} milik server
  yang sedang jalan, dan browser akan mulai gagal memuat berkas JS-nya.

  ${bold("Hentikan dulu server yang lama:")}

    ${dim("lsof -ti:" + port + " | xargs kill -9")}

  Lalu jalankan lagi perintah ini.
`);
  process.exit(1);
}
