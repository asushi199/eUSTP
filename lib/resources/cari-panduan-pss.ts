import { SEKSYEN_PANDUAN_PSS, sauhItemPss, type BahanPss, type SeksyenPss } from "./panduan-pss";
import { normalizeResourceQuery } from "./search";

export type HasilPss = { bahan: BahanPss; seksyen: string; kumpulan: string };

/** Cari bahan merentas semua bahagian: tajuk fail, kumpulan, bahagian, jenis atau tahun. */
export function cariBahanPss(carian: string, seksyen: SeksyenPss[] = SEKSYEN_PANDUAN_PSS): HasilPss[] {
  const kata = normalizeResourceQuery(carian).split(" ").filter((k) => k && k !== "&");
  if (kata.length === 0) return [];
  return seksyen.flatMap((s) =>
    s.kumpulan.flatMap((k) =>
      k.bahan
        .filter((b) => {
          const teks = normalizeResourceQuery(
            [b.tajuk, k.tajuk, s.tajuk, b.jenis, b.tahun ?? ""].join(" "),
          );
          return kata.every((w) => teks.includes(w));
        })
        .map((b) => ({ bahan: b, seksyen: s.tajuk, kumpulan: k.tajuk })),
    ),
  );
}

export function bilanganBahanSeksyen(s: SeksyenPss): number {
  return s.kumpulan.reduce((n, k) => n + k.bahan.length, 0);
}

/** Bahagian yang mengandungi sauh: "nilam" (bahagian) atau "item-1-2" (item instrumen). */
export function seksyenBagiSauh(sauh: string): string | null {
  const jumpa = SEKSYEN_PANDUAN_PSS.find(
    (s) => s.id === sauh || s.kumpulan.some((k) => k.item?.some((i) => sauhItemPss(i) === sauh)),
  );
  return jumpa?.id ?? null;
}
