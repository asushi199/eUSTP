/**
 * Sektor PPD Manjung (senarai tetap) + padanan pegawai Direktori PPD kepada sektor daripada
 * jawatan. Tulen — selamat untuk klien. `direktori_ppd` tiada lajur sektor; padanan ini hanya
 * untuk menyusun cadangan pegawai (sektor dipilih dahulu), bukan sekatan.
 */

export const SEKTOR_PPD = [
  "Sektor Pembelajaran",
  "Sektor Pengurusan Sekolah",
  "Sektor Pembangunan Murid",
  "Sektor Perancangan",
  "Sektor Pengurusan",
] as const;
export type SektorPpd = (typeof SEKTOR_PPD)[number];

export function isSektorPpd(v: string): v is SektorPpd {
  return (SEKTOR_PPD as readonly string[]).includes(v);
}

function normal(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9+&]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Sektor bagi jawatan dalam Direktori PPD; null = tidak dipadankan (cth. PPD sendiri). */
export function sektorDariJawatan(jawatan: string): SektorPpd | null {
  const j = normal(jawatan);
  if (!j) return null;
  // Timbalan PPD mengetuai sektor — nama sektor dalam kurungan.
  if (/PENGURUSAN SEKOLAH/.test(j)) return "Sektor Pengurusan Sekolah";
  if (/PEMBANGUNAN MURID|BAKAT MURID|HAL EHWAL MURID|KAUNSEL|PSIKOLOGI/.test(j)) return "Sektor Pembangunan Murid";
  if (/PERANCANGAN/.test(j)) return "Sektor Perancangan";
  if (/^SIP\+|PENDIDIKAN SWASTA|PENTAKSIRAN|PEPERIKSAAN/.test(j)) return "Sektor Pengurusan Sekolah";
  if (
    /PEMBELAJARAN|SISC\+|PENDIDIKAN ISLAM|PENDIDIKAN KHAS|PEMULIHAN|PRASEKOLAH|RENDAH|MENENGAH|SUMBER DAN TEKNOLOGI/.test(j)
  ) {
    return "Sektor Pembelajaran";
  }
  if (/PEGAWAI TADBIR|AKAUNTAN|PEMBANTU TADBIR|JURUTERA|KEWANGAN|PENTADBIRAN|ASET/.test(j)) return "Sektor Pengurusan";
  return null;
}

export type PegawaiPilihan = { nama: string; jawatan: string; sektor: SektorPpd | null };

/**
 * Cadangan pegawai untuk combobox: tapis ikut teks (nama/jawatan, semua perkataan), pegawai
 * sektor dipilih didahulukan; susunan asal (susunan Direktori PPD) dikekalkan dalam setiap kumpulan.
 */
export function susunCadanganPegawai(
  senarai: readonly PegawaiPilihan[],
  sektor: string,
  carian: string,
): { sektorIni: PegawaiPilihan[]; lain: PegawaiPilihan[] } {
  const token = normal(carian).split(" ").filter(Boolean);
  const padan = senarai.filter((p) => {
    const h = normal(`${p.nama} ${p.jawatan}`);
    return token.every((t) => h.includes(t));
  });
  return {
    sektorIni: padan.filter((p) => sektor && p.sektor === sektor),
    lain: padan.filter((p) => !sektor || p.sektor !== sektor),
  };
}
