/**
 * Identiti pelapor Laporan DPD & PSS.
 *
 * Sejak Dis 2026 borang dibuka kepada semua. Pelapor memilih identiti:
 * - GPICT / GPM / DELIMA → nama ditarik daripada Direktori Sekolah (snapshot).
 * - LAIN → pelapor menaip nama dan jawatan sendiri.
 *
 * Fail ini selamat untuk klien & pelayan (tiada import DB).
 */

export const PELAPOR_KATEGORI = ["GPICT", "GPM", "DELIMA", "LAIN"] as const;
export type PelaporKategori = (typeof PELAPOR_KATEGORI)[number];

/** Kategori yang namanya diambil daripada Direktori Sekolah. */
export const PELAPOR_KATEGORI_DIREKTORI = ["GPICT", "GPM", "DELIMA"] as const;
export type PelaporKategoriDirektori = (typeof PELAPOR_KATEGORI_DIREKTORI)[number];

export const PELAPOR_KATEGORI_INFO: Record<
  PelaporKategori,
  { short: string; label: string }
> = {
  GPICT: { short: "GPICT", label: "Guru Penyelaras ICT" },
  GPM: { short: "GPM", label: "Guru Perpustakaan dan Media" },
  DELIMA: { short: "GP DELIMa", label: "Guru Penyelaras DELIMa" },
  LAIN: { short: "Lain-lain", label: "Isi nama dan jawatan sendiri" },
};

export const PELAPOR_NAMA_MAX = 120;
export const PELAPOR_JAWATAN_MAX = 120;

/** Peta nama penyelaras setiap sekolah (kod sekolah → nama). */
export type SchoolReporterMap = Record<
  string,
  Partial<Record<PelaporKategoriDirektori, string>>
>;

export function isPelaporKategori(v: string): v is PelaporKategori {
  return (PELAPOR_KATEGORI as readonly string[]).includes(v);
}

export function isPelaporKategoriDirektori(v: string): v is PelaporKategoriDirektori {
  return (PELAPOR_KATEGORI_DIREKTORI as readonly string[]).includes(v);
}

/** Susunan pilihan: identiti utama laporan didahulukan, Lain-lain sentiasa terakhir. */
export function pelaporKategoriOrder(utama: PelaporKategoriDirektori): PelaporKategori[] {
  return [
    utama,
    ...PELAPOR_KATEGORI_DIREKTORI.filter((k) => k !== utama),
    "LAIN",
  ];
}

export function directoryReporterName(
  reporters: SchoolReporterMap,
  schoolCode: string,
  kategori: PelaporKategoriDirektori,
): string {
  if (!schoolCode) return "";
  return reporters[schoolCode]?.[kategori]?.trim() ?? "";
}

export type PelaporPilihan = {
  kategori: PelaporKategori;
  namaLain: string;
  jawatanLain: string;
};

/** Semakan klien: adakah bahagian pelapor sudah lengkap? */
export function isPelaporLengkap(
  pilihan: PelaporPilihan,
  reporters: SchoolReporterMap,
  schoolCode: string,
): boolean {
  if (!schoolCode) return false;
  if (pilihan.kategori === "LAIN") {
    return pilihan.namaLain.trim().length >= 3 && pilihan.jawatanLain.trim().length >= 2;
  }
  return Boolean(directoryReporterName(reporters, schoolCode, pilihan.kategori));
}

/** Mesej ralat klien apabila bahagian pelapor belum lengkap (null jika lengkap). */
export function pelaporRalat(
  pilihan: PelaporPilihan,
  reporters: SchoolReporterMap,
  schoolCode: string,
): string | null {
  if (isPelaporLengkap(pilihan, reporters, schoolCode)) return null;
  if (pilihan.kategori === "LAIN") {
    return "Sila isi nama penuh dan jawatan anda.";
  }
  const info = PELAPOR_KATEGORI_INFO[pilihan.kategori];
  return `Nama ${info.short} bagi sekolah ini belum direkodkan. Kemas kini Direktori Sekolah atau pilih identiti lain.`;
}
