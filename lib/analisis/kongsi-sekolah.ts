/**
 * Data analisis SATU sekolah untuk dikongsi dengan sistem sekolah itu sendiri (cth. portal
 * SJK (C) Uk Ing, kod ABC1053) melalui `GET /api/kongsi/sekolah/[kod]` — DELIMa, DCS dan ESN.
 * AINS sengaja TIDAK dikongsi (cara kutipan data belum stabil, keputusan pengguna 2026-11-30).
 *
 * Hanya angka peringkat sekolah + angka rujukan daerah/PKG; tiada nama murid/guru. Fail ini
 * tulen (tiada DB) supaya boleh diuji; query dalam `kongsi-sekolah-queries.ts`.
 */
import { DCS_TARIKH_AKHIR, type DcsSnapshot } from "./dcs-types";
import { ESN_TARIKH_AKHIR, type EsnSnapshot, type EsnStatus } from "./esn-types";

/** Versi bentuk jawapan — naikkan jika medan diubah/dibuang (penambahan medan tidak perlu). */
export const KONGSI_VERSI = 1;

/** [siap/aktif, jumlah] */
export type KongsiPasangan = [siap: number, jumlah: number];

export type KongsiDelima = {
  /** Tarikh akhir data (hujung tempoh), YYYY-MM-DD. */
  tarikh: string;
  /** Cth. "1 Jan – 16 Okt 2026". */
  tempoh: string;
  guru: KongsiPasangan | null;
  murid: KongsiPasangan | null;
  /** Peratus murid aktif sekolah (null jika tiada angka murid). */
  muridPct: number | null;
  /** Peratus murid aktif seluruh daerah (PPD). */
  daerahMuridPct: number;
  /** Satu titik setiap bulan bagi tahun snapshot terbaharu (bulan 1–12, menaik). */
  bulanan: { bulan: number; muridPct: number; daerahMuridPct: number }[];
};

export type KongsiDcs = {
  /** Tarikh bacaan snapshot, YYYY-MM-DD. */
  tarikh: string;
  tahun: number;
  tarikhAkhir: string | null;
  murid: KongsiPasangan;
  kelas: KongsiPasangan;
  /** Skor purata Tahun 6 sekolah (null = tiada dalam senarai Top Schools). */
  skorT6: number | null;
  pkg: string;
  /** Peratus murid Tahun 6 PKG yang selesai. */
  pkgT6Pct: number | null;
  /** Kedudukan skor Tahun 6 sekolah dalam daerah (1 = tertinggi; null jika tiada skor). */
  kedudukan: number | null;
  /** Bilangan sekolah daerah yang ada skor Tahun 6. */
  bilBerskor: number;
};

export type KongsiEsn = {
  tarikh: string;
  tahun: number;
  tarikhAkhir: string | null;
  status: EsnStatus;
  murid: KongsiPasangan;
  kelas: KongsiPasangan;
  /** Peratus murid selesai bagi semua sekolah sejenis (rendah/menengah) dalam daerah. */
  daerahMuridPct: number | null;
};

export type KongsiSekolah = {
  v: typeof KONGSI_VERSI;
  kod: string;
  /** Masa jawapan dijana (ISO) — berguna untuk menyemak cache. */
  dijana: string;
  delima: KongsiDelima | null;
  dcs: KongsiDcs | null;
  esn: KongsiEsn | null;
};

/** Kod sekolah KPM: 3 huruf + 4 digit (cth. ABC1053). */
export const isKodSekolah = (k: string) => /^[A-Z]{3}\d{4}$/.test(k);

const BULAN_MS = ["jan", "feb", "mac", "apr", "mei", "jun", "jul", "ogo", "sep", "okt", "nov", "dis"];

/** "1 Jan – 16 Okt 2026" → "2026-10-16" (hujung tempoh). null jika format tidak dikenali. */
export function tarikhDariTempoh(tempoh: string): string | null {
  const m = tempoh.match(/[–-]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*$/);
  if (!m) return null;
  const b = BULAN_MS.findIndex((x) => m[2].toLowerCase().startsWith(x));
  if (b < 0) return null;
  return `${m[3]}-${String(b + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

const pct1 = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

/** Baris DELIMa yang diperlukan (snapshot daerah + baris sekolah itu dalam snapshot yang sama). */
export type DelimaBaris = {
  period: string;
  tempoh: string;
  capturedOn: string;
  daerahMuridPct: number;
  guruAktif: number | null;
  guruJumlah: number | null;
  muridAktif: number | null;
  muridJumlah: number | null;
  muridPct: number | null;
};

/**
 * DELIMa sekolah: snapshot terbaharu yang ada baris sekolah itu, dan trend bulanan tahun yang
 * sama (satu snapshot sebulan di eUSTP). `rows` = snapshot yang ada baris sekolah, sebarang susunan.
 */
export function kongsiDelima(rows: readonly DelimaBaris[]): KongsiDelima | null {
  if (!rows.length) return null;
  const urut = [...rows].sort((a, b) => a.period.localeCompare(b.period));
  const akhir = urut[urut.length - 1]!;
  const tahun = akhir.period.slice(0, 4);
  const pasangan = (a: number | null, j: number | null): KongsiPasangan | null => (a == null || j == null || j <= 0 ? null : [a, j]);
  return {
    tarikh: tarikhDariTempoh(akhir.tempoh) ?? akhir.capturedOn,
    tempoh: akhir.tempoh,
    guru: pasangan(akhir.guruAktif, akhir.guruJumlah),
    murid: pasangan(akhir.muridAktif, akhir.muridJumlah),
    muridPct: akhir.muridPct,
    daerahMuridPct: akhir.daerahMuridPct,
    bulanan: urut
      .filter((r) => r.period.startsWith(`${tahun}-`) && r.muridPct != null)
      .map((r) => ({ bulan: Number(r.period.slice(5, 7)), muridPct: r.muridPct!, daerahMuridPct: r.daerahMuridPct })),
  };
}

/** DCS sekolah daripada snapshot daerah terbaharu; null jika sekolah tiada dalam snapshot. */
export function kongsiDcs(s: DcsSnapshot, kod: string): KongsiDcs | null {
  const x = s.sekolah.find((r) => r.kod === kod);
  if (!x) return null;
  const pkg = s.pkg.find((p) => p.pkg === x.pkg);
  const berskor = s.sekolah.filter((r) => r.skorT6 != null);
  return {
    tarikh: s.capturedOn,
    tahun: s.tahun,
    tarikhAkhir: DCS_TARIKH_AKHIR[s.tahun] ?? null,
    murid: [x.muridSiap, x.muridJumlah],
    kelas: [x.kelasSiap, x.kelasJumlah],
    skorT6: x.skorT6,
    pkg: x.pkg,
    pkgT6Pct: pkg?.tahap.t6?.pct ?? null,
    // skor sama = kedudukan sama (1 + bilangan sekolah yang skornya lebih tinggi)
    kedudukan: x.skorT6 == null ? null : 1 + berskor.filter((r) => r.skorT6! > x.skorT6!).length,
    bilBerskor: berskor.length,
  };
}

/** ESN sekolah daripada snapshot daerah terbaharu; null jika sekolah tiada dalam snapshot. */
export function kongsiEsn(s: EsnSnapshot, kod: string): KongsiEsn | null {
  const x = s.sekolah.find((r) => r.kod === kod);
  if (!x) return null;
  const kump = s.ringkasan.find((r) => r.jenis === x.jenis)?.murid ?? [];
  return {
    tarikh: s.capturedOn,
    tahun: s.tahun,
    tarikhAkhir: ESN_TARIKH_AKHIR[s.tahun] ?? null,
    status: x.status,
    murid: [x.muridSiap, x.muridJumlah],
    kelas: [x.kelasSiap, x.kelasJumlah],
    daerahMuridPct: pct1(
      kump.reduce((a, k) => a + k.selesai, 0),
      kump.reduce((a, k) => a + k.jumlah, 0),
    ),
  };
}
