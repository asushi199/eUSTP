/**
 * Sektor PPD Manjung (senarai tetap) + padanan pegawai Direktori PPD kepada sektor daripada
 * jawatan. Tulen — selamat untuk klien. `direktori_ppd` tiada lajur sektor; padanan ini hanya
 * untuk menyusun cadangan pegawai (sektor dipilih dahulu), bukan sekatan.
 */

/**
 * 8 sektor/unit PPD Manjung — kumpulan `pegawai_ppd.sektor` (senarai pegawai PPD yang diselenggara
 * USTP): PEMBELAJARAN, PENGURUSAN_SEKOLAH, PEMBANGUNAN_MURID, PERANCANGAN, PENGURUSAN, PENTAKSIRAN,
 * PSIKOLOGI_KAUNSELING, USTP. PPD_PENTADBIRAN (PPD sendiri) sengaja tidak disenaraikan (pengguna,
 * 2026-12-02) — PPD masih boleh dipilih sebagai pegawai di bawah "Pegawai lain".
 */
export const SEKTOR_PPD = [
  "Sektor Pembelajaran",
  "Sektor Pengurusan Sekolah",
  "Sektor Pembangunan Murid",
  "Sektor Perancangan",
  "Sektor Pengurusan",
  "Unit Pentaksiran dan Peperiksaan",
  "Unit Psikologi dan Kaunseling",
  "Unit Sumber dan Teknologi Pendidikan (USTP)",
] as const;
export type SektorPpd = (typeof SEKTOR_PPD)[number];

export function isSektorPpd(v: string): v is SektorPpd {
  return (SEKTOR_PPD as readonly string[]).includes(v);
}

function normal(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9+&]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Sektor bagi jawatan dalam Direktori PPD (ikut pengelasan `pegawai_ppd`, Dis 2026); null = tidak
 * dipadankan. Susunan semakan penting: unit khusus dahulu, kemudian sektor (Timbalan PPD mengetuai
 * sektor — nama sektor dalam kurungan), staf pentadbiran terakhir.
 */
export function sektorDariJawatan(jawatan: string): SektorPpd | null {
  const j = normal(jawatan);
  if (!j) return null;
  if (/SUMBER DAN TEKNOLOGI/.test(j)) return "Unit Sumber dan Teknologi Pendidikan (USTP)";
  if (/PENTAKSIRAN|PEPERIKSAAN/.test(j)) return "Unit Pentaksiran dan Peperiksaan";
  if (/KAUNSEL|PSIKOLOGI/.test(j)) return "Unit Psikologi dan Kaunseling";
  if (/PENGURUSAN SEKOLAH/.test(j)) return "Sektor Pengurusan Sekolah";
  if (/PEMBANGUNAN MURID|BAKAT MURID|HAL EHWAL MURID/.test(j)) return "Sektor Pembangunan Murid";
  if (/PERANCANGAN/.test(j)) return "Sektor Perancangan";
  if (/^SIP\+|PENDIDIKAN SWASTA|PRASEKOLAH|RENDAH|MENENGAH|TINGKATAN 6/.test(j)) return "Sektor Pengurusan Sekolah";
  if (/PEMBELAJARAN|SISC\+|PENDIDIKAN ISLAM|PENDIDIKAN KHAS|PEMULIHAN/.test(j)) return "Sektor Pembelajaran";
  if (
    /PEGAWAI TADBIR|AKAUNTAN|PEMBANTU TADBIR|PEMBANTU OPERASI|JURUTERA|JURUTEKNIK|PEMANDU|TEKNOLOGI MAKLUMAT|KEWANGAN|PENTADBIRAN|ASET/.test(j)
  ) {
    return "Sektor Pengurusan";
  }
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
