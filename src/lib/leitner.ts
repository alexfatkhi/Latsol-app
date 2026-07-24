/**
 * Konstanta Leitner dipisah dari server action karena modul ber-"use server"
 * hanya boleh mengekspor fungsi async — nilai biasa tidak bisa ikut, padahal
 * komponen klien perlu tahu batas box untuk menggambar level hafalan.
 */

/** Interval ulang (dalam hari) per box. Indeks 0 tidak dipakai. */
export const BOX_INTERVALS = [0, 1, 2, 4, 7, 15];

/** Box tertinggi yang bisa dicapai sebuah kartu. */
export const MAX_BOX = BOX_INTERVALS.length - 1;

/** Mulai dari box ini, kartu dianggap sudah dikuasai. */
export const MASTERED_BOX = 4;
