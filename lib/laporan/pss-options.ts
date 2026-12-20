/**
 * Pilihan rasmi Borang Laporan PSS (selaras instrumen Google Form PPD Manjung).
 */

export const PSS_DIMENSI_OPTIONS = [
  { kod: "PROGRAM GALAKAN MEMBACA", label: "Program Galakan Membaca" },
  { kod: "PENGURUSAN", label: "Pengurusan" },
  { kod: "LITERASI MAKLUMAT", label: "Literasi Maklumat" },
  { kod: "TV PSS", label: "TV PSS" },
] as const;

export const PSS_DIMENSI_KOD_LIST = PSS_DIMENSI_OPTIONS.map((d) => d.kod);

export const PSS_TOTAL_SEKOLAH = 102;
export const PSS_PELAPOR_JAWATAN = "GPM";

export function pssDimensiLabel(kod: string): string {
  const hit = PSS_DIMENSI_OPTIONS.find((d) => d.kod === kod.trim().toUpperCase());
  return hit ? hit.label : kod || "Tidak dinyatakan";
}

/** Kira tempoh lalai dalam hari inklusif (cth. tarikh sama = "1 hari"). */
export function computePssTempoh(tarikhMula: string, tarikhTamat: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikhMula)) return "";
  const end = /^\d{4}-\d{2}-\d{2}$/.test(tarikhTamat) ? tarikhTamat : tarikhMula;
  const startMs = Date.parse(`${tarikhMula}T00:00:00Z`);
  const endMs = Date.parse(`${end}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return "";
  const days = Math.round((endMs - startMs) / 86_400_000) + 1;
  return `${days} hari`;
}
