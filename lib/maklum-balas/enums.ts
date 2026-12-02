/**
 * Nilai tetap alat Maklum Balas Sekolah (CoE Tools). Tulen — selamat diimport komponen klien.
 * Status & sasaran sama seperti MJKD (kod DB sama), tetapi modul ini berdiri sendiri supaya
 * tidak terjejas apabila modul MJKD dibuang selepas 2026.
 */

export const NAMA_ALAT_MB = "Maklum Balas Sekolah";
export const ACCENT_MB = "#0E7490";

export const STATUS_MB = ["SELESAI", "DALAM_PELAKSANAAN", "BELUM", "TIDAK_BERKAITAN"] as const;
export type StatusMb = (typeof STATUS_MB)[number];

export const STATUS_MB_LABEL: Record<StatusMb, string> = {
  SELESAI: "Selesai",
  DALAM_PELAKSANAAN: "Dalam Pelaksanaan",
  BELUM: "Akan Dilaksanakan",
  TIDAK_BERKAITAN: "Tidak Berkaitan",
};

/** Huruf ringkas untuk sel matriks sekolah × perkara. */
export const STATUS_MB_SINGKAT: Record<StatusMb, string> = {
  SELESAI: "S",
  DALAM_PELAKSANAAN: "D",
  BELUM: "A",
  TIDAK_BERKAITAN: "T",
};

/** Kelas warna (tanpa biru — biru dihadkan 2 unsur setiap skrin). */
export const STATUS_MB_WARNA: Record<StatusMb, string> = {
  SELESAI: "bg-storm-deep text-white",
  DALAM_PELAKSANAAN: "bg-storm-mist/50 text-storm-deep",
  BELUM: "bg-bloom-rose text-bloom-deep",
  TIDAK_BERKAITAN: "bg-fog text-graphite",
};

export function isStatusMb(v: string): v is StatusMb {
  return (STATUS_MB as readonly string[]).includes(v);
}

export const SASARAN_MB = ["SEMUA", "SR", "SM", "SJK"] as const;
export type SasaranMb = (typeof SASARAN_MB)[number];

export const SASARAN_MB_LABEL: Record<SasaranMb, string> = {
  SEMUA: "Semua sekolah",
  SR: "Sekolah rendah (SK, SJKC, SJKT)",
  SM: "Sekolah menengah",
  SJK: "SJK (SJKC dan SJKT)",
};

export function isSasaranMb(v: string): v is SasaranMb {
  return (SASARAN_MB as readonly string[]).includes(v);
}

/** Bukti: TIADA = bahagian bukti disorok; WAJIB = wajib bagi status Selesai / Dalam Pelaksanaan. */
export const MOD_BUKTI = ["TIADA", "PILIHAN", "WAJIB"] as const;
export type ModBukti = (typeof MOD_BUKTI)[number];

export const MOD_BUKTI_LABEL: Record<ModBukti, string> = {
  TIADA: "Tiada bukti",
  PILIHAN: "Bukti pilihan",
  WAJIB: "Bukti wajib (Selesai / Dalam Pelaksanaan)",
};

export function isModBukti(v: string): v is ModBukti {
  return (MOD_BUKTI as readonly string[]).includes(v);
}

/** Status yang memerlukan bukti apabila mod bukti WAJIB. */
export function statusPerluBukti(status: string): boolean {
  return status === "SELESAI" || status === "DALAM_PELAKSANAAN";
}

/** Had yang boleh ditetapkan USTP. */
export const HAD_ITEM_MAKS = 100;
export const HAD_ITEM_LALAI = 30;
export const HARI_BUKA_LALAI = 60;
/** Tarikh tutup maksimum tidak boleh melebihi ini dari hari dicipta/dikemas kini. */
export const HARI_BUKA_MAKS = 365;
export const CATATAN_MIN_MAKS = 500;

/** Hari ini (waktu Kuala Lumpur) sebagai YYYY-MM-DD. */
export function hariIniKl(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Tambah `hari` kepada tarikh ISO (YYYY-MM-DD) tanpa zon masa. */
export function tambahHari(iso: string, hari: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return new Date(t + hari * 86_400_000).toISOString().slice(0, 10);
}

export function isTarikhIso(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export type TetapanBuka = {
  dibuka: boolean;
  digantung: boolean;
  tarikhTutup: string | null;
  tarikhTutupMaks: string;
};

/**
 * Borang menerima jawapan bila sektor membukanya, USTP tidak menggantungnya, dan hari ini
 * (waktu KL) belum melepasi tarikh tutup (hari terakhir yang masih dibenarkan) mahupun had USTP.
 */
export function borangTerbuka(b: TetapanBuka, now: Date = new Date()): boolean {
  if (!b.dibuka || b.digantung || !b.tarikhTutup) return false;
  const hari = hariIniKl(now);
  return hari <= b.tarikhTutup && hari <= b.tarikhTutupMaks;
}

export type StatusBorang = "DRAF" | "DIBUKA" | "DITUTUP" | "DIGANTUNG";

export const STATUS_BORANG_LABEL: Record<StatusBorang, string> = {
  DRAF: "Draf",
  DIBUKA: "Dibuka",
  DITUTUP: "Ditutup",
  DIGANTUNG: "Digantung",
};

/** Status paparan: DIGANTUNG (USTP) > DIBUKA > DRAF (belum pernah dibuka) > DITUTUP. */
export function statusBorang(
  b: TetapanBuka & { pertamaDibuka: Date | string | null },
  now: Date = new Date(),
): StatusBorang {
  if (b.digantung) return "DIGANTUNG";
  if (borangTerbuka(b, now)) return "DIBUKA";
  if (!b.pertamaDibuka) return "DRAF";
  return "DITUTUP";
}

const NAMA_HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

/** Hari berbaki sebelum ditutup (waktu KL): 0 = hari ini hari terakhir, negatif = sudah lepas. */
export function bakiHariTutup(
  tutup: string,
  now: Date = new Date(),
): { hari: number; namaHari: string } {
  const t = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
  return {
    hari: Math.round((t(tutup) - t(hariIniKl(now))) / 86_400_000),
    namaHari: NAMA_HARI[new Date(t(tutup)).getUTCDay()] ?? "",
  };
}

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Mac",
  "April",
  "Mei",
  "Jun",
  "Julai",
  "Ogos",
  "September",
  "Oktober",
  "November",
  "Disember",
];

/** "27 Februari 2026" daripada "2026-02-27" (tanpa pergantungan zon masa). */
export function formatTarikhMs(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${NAMA_BULAN[m - 1] ?? m} ${y}`;
}

/** Masa tempatan ringkas, cth. "2 Dis 2026, 10:15 PG". */
export function formatMasaMs(d: Date | string): string {
  const t = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(t.getTime())) return "";
  return t.toLocaleString("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
