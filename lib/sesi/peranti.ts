/** Nama peranti yang boleh dibaca daripada User-Agent, cth. "Chrome · Windows". Anggaran sahaja. */

/** Urutan penting: Edge/Opera/Samsung turut menyebut "Chrome", dan Chrome menyebut "Safari". */
const PELAYAR: [RegExp, string][] = [
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const SISTEM: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/CrOS/, "Chromebook"],
  [/Windows/, "Windows"],
  [/Macintosh|Mac OS X/, "Mac"],
  [/Linux/, "Linux"],
];

const cari = (senarai: [RegExp, string][], ua: string) => senarai.find(([re]) => re.test(ua))?.[1];

export function namaPeranti(userAgent: string): string {
  const pelayar = cari(PELAYAR, userAgent);
  const sistem = cari(SISTEM, userAgent);
  return [pelayar, sistem].filter(Boolean).join(" · ") || "Peranti tidak dikenali";
}

/** JWT tamat 30 hari selepas aktiviti terakhir (lalai Auth.js). */
export const TEMPOH_SESI_MS = 30 * 24 * 60 * 60 * 1000;

export type StatusSesi = "AKTIF" | "LOG_KELUAR" | "DITAMATKAN" | "TUKAR_KATA_LALUAN" | "TAMAT_TEMPOH";

export const LABEL_STATUS_SESI: Record<StatusSesi, string> = {
  AKTIF: "Aktif",
  LOG_KELUAR: "Log keluar sendiri",
  DITAMATKAN: "Dilog keluar dari jauh",
  TUKAR_KATA_LALUAN: "Kata laluan ditukar",
  TAMAT_TEMPOH: "Tamat tempoh",
};

export function statusSesi(
  s: { aktifTerakhir: Date; tamatPada: Date | null; sebabTamat: string },
  kini = Date.now(),
): StatusSesi {
  if (s.tamatPada) {
    return s.sebabTamat === "LOG_KELUAR" || s.sebabTamat === "TUKAR_KATA_LALUAN"
      ? s.sebabTamat
      : "DITAMATKAN";
  }
  return kini - s.aktifTerakhir.getTime() > TEMPOH_SESI_MS ? "TAMAT_TEMPOH" : "AKTIF";
}
