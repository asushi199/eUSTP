/** Mesej ralat laluan awam alat Maklum Balas Sekolah (tulen — selamat untuk klien). */

export const MESEJ_DB_PERLAHAN =
  "Pangkalan data mengambil masa terlalu lama. Sila cuba semula sebentar lagi.";

/** Komit mungkin berlaku selepas timeout, jadi status tidak pasti. */
export const MESEJ_PENGHANTARAN_TIDAK_PASTI =
  "Sambungan perlahan — status penghantaran tidak pasti. Sila cuba hantar semula. " +
  "Jika sistem menyatakan sekolah sudah menghantar, hubungi pegawai sektor yang mengedarkan borang ini untuk nombor tiket.";

/** Ralat rangkaian/500 di klien (tindakan pelayan melontar). */
export const MESEJ_RALAT_SAMBUNGAN = "Sambungan bermasalah. Sila cuba semula sebentar lagi.";

/** Ralat umum selain timeout (tanpa mendedahkan mesej dalaman). */
export const MESEJ_RALAT_UMUM = "Gagal memproses permintaan. Sila cuba semula.";

export const MESEJ_PAUTAN_URUS_TIDAK_SAH =
  "Pautan urus tidak sah atau telah dijana semula. Hubungi USTP PPD Manjung.";

export const MESEJ_DIGANTUNG = "Borang ini digantung oleh USTP. Hubungi USTP PPD Manjung.";

/** Ralat yang dilontar oleh `withDbTimeout()`. */
export function isRalatTimeoutDb(e: unknown): boolean {
  return e instanceof Error && /Pangkalan data tidak bertindak balas/.test(e.message);
}

/** Pautan "muat semula" ke URL yang sama (termasuk parameter carian). */
export function pautanMuatSemula(
  path: string,
  params: Record<string, string | string[] | undefined> = {},
): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) v.forEach((x) => q.append(k, x));
    else if (v !== undefined && v !== "") q.set(k, v);
  }
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
