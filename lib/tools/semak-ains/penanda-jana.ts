/**
 * Penjana versi RINGKAS penanda Verix (Node sahaja — guna terser; jangan import dalam komponen).
 *
 * Kenapa: penanda penuh (penanda.js dengan komen + tiga bahasa) ~42 000 aksara selepas dikod.
 * Chrome Android hanya menjalankan penanda melalui cadangan bar alamat, dan penanda sepanjang itu
 * TIDAK dicadangkan (disahkan pengguna 2026-11-30: penanda pendek muncul, Verix tidak). Versi
 * ringkas = bahasa lain dibuang + komen/ruang dibuang + nama pemboleh ubah setempat dipendekkan.
 * `compress` dimatikan (tiada penulisan semula logik); `utama.toString()` tetap berfungsi kerana
 * fungsi itu kendiri.
 *
 * Output: public/tools/semak-ains/penanda.min.json — dijana oleh `npm run penanda:jana`, dikomit,
 * dan ujian penanda-jana.test.ts menolak jika ia tidak selari dengan penanda.js.
 */
import { createHash } from "node:crypto";
import { minify } from "terser";

export const BAHASA_PENANDA = ["ms", "zh", "ta"] as const;
export type BahasaPenanda = (typeof BAHASA_PENANDA)[number];
/** `cap` = SHA-256 (hex) kod setiap bahasa — dibenamkan dalam penanda pemuat telefon (penanda-pautan.ts). */
export type PenandaMin = { versi: number; cap: Record<BahasaPenanda, string> } & Record<BahasaPenanda, string>;

export function capKod(kod: string): string {
  return createHash("sha256").update(kod, "utf8").digest("hex");
}

/** Buang blok TEKS bagi bahasa selain `bahasa` (penanda komen /*<xx>*\/ … /*</xx>*\/). */
export function pilihBahasaPenanda(sumber: string, bahasa: BahasaPenanda): string {
  return sumber.replace(/\/\*<(ms|zh|ta)>\*\/[\s\S]*?\/\*<\/\1>\*\//g, (blok, b: string) => (b === bahasa ? blok : ""));
}

export function versiPenanda(sumber: string): number {
  const v = Number(sumber.match(/VERSI_PENANDA\s*=\s*(\d+)/)?.[1]);
  if (!Number.isInteger(v) || v <= 0) throw new Error("VERSI_PENANDA tidak ditemui dalam penanda.js");
  return v;
}

export async function janaPenandaMin(sumber: string): Promise<PenandaMin> {
  const hasil = { versi: versiPenanda(sumber), cap: {} } as PenandaMin;
  for (const bahasa of BAHASA_PENANDA) {
    const r = await minify(pilihBahasaPenanda(sumber, bahasa), {
      compress: false,
      mangle: true,
      format: { comments: false },
    });
    if (!r.code) throw new Error(`terser gagal (${bahasa})`);
    hasil[bahasa] = r.code;
    hasil.cap[bahasa] = capKod(r.code);
  }
  return hasil;
}
