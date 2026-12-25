/**
 * Instrumen Kunjung Bantu PSS — berdasarkan borang JPN Perak "INSTRUMEN DRiFT PENARAFAN PSS
 * PERAK" (Google Form lama), disesuaikan untuk NEXa:
 * - Pelapor tetap GPM sekolah (nama daripada Direktori Sekolah).
 * - Dua pusingan setahun: Awal Tahun & Akhir Tahun (satu rekod setiap sekolah setiap pusingan).
 *   Sesi dibuka/ditutup oleh admin (Tetapan Sesi) — bukan ikut tarikh kalendar.
 * - Tambahan: Enrolmen murid semasa, pautan saluran TV PSS, nama pasukan TV PSS dan
 *   nama & telefon guru bertanggungjawab (disalin ke Direktori Sekolah sebagai GP TVPSS).
 * - Nisbah koleksi buku dikira automatik (SR 1:15, SM 1:20 — buku bagi setiap murid).
 *
 * Fail tulen (tiada DB) — selamat diimport komponen klien.
 */

import { displayMobile, normalizeMalaysianMobile } from "@/lib/direktori/config";
import type { Peringkat } from "@/lib/sekolah/jenis-sekolah";

export const NAMA_INSTRUMEN_PSS = "Kunjung Bantu PSS";
export const TAJUK_RASMI_PSS = "Instrumen Penarafan Pusat Sumber Sekolah (PSS)";
export const ACCENT_KUNJUNG_BANTU_PSS = "#7C3AED";

/* ------------------------------ Sesi (pusingan) ------------------------------ */

export const PUSINGAN = ["AWAL", "AKHIR"] as const;
export type Pusingan = (typeof PUSINGAN)[number];
export const LABEL_PUSINGAN: Record<Pusingan, string> = {
  AWAL: "Awal Tahun",
  AKHIR: "Akhir Tahun",
};

/** Kod sesi, cth. "2027-AWAL". */
export function kodSesi(tahun: number, pusingan: Pusingan): string {
  return `${tahun}-${pusingan}`;
}

export function huraiSesi(sesi: string): { tahun: number; pusingan: Pusingan } | null {
  const m = /^(\d{4})-(AWAL|AKHIR)$/.exec(sesi.trim().toUpperCase());
  if (!m) return null;
  return { tahun: Number(m[1]), pusingan: m[2] as Pusingan };
}

export function labelSesi(sesi: string): string {
  const h = huraiSesi(sesi);
  return h ? `${LABEL_PUSINGAN[h.pusingan]} ${h.tahun}` : sesi;
}

/** Sesi lalai jika belum ada sesi didaftarkan admin: Awal Tahun Jan–Jun, Akhir Tahun Jul–Dis. */
export function sesiLalai(now = new Date()): string {
  const my = new Date(now.getTime() + 8 * 3600_000);
  return kodSesi(my.getUTCFullYear(), my.getUTCMonth() < 6 ? "AWAL" : "AKHIR");
}

/** Susun kod sesi terkini dahulu (tahun menurun, Akhir sebelum Awal). */
export function susunSesiTerkini(a: string, b: string): number {
  const ha = huraiSesi(a);
  const hb = huraiSesi(b);
  if (!ha || !hb) return a.localeCompare(b);
  if (ha.tahun !== hb.tahun) return hb.tahun - ha.tahun;
  return PUSINGAN.indexOf(hb.pusingan) - PUSINGAN.indexOf(ha.pusingan);
}

/* ------------------------- Tetapan Sesi (dibuka/ditutup admin) ------------------------- */

export const STATUS_SESI = ["DIBUKA", "DITUTUP"] as const;
export type StatusSesi = (typeof STATUS_SESI)[number];
export const LABEL_STATUS_SESI: Record<StatusSesi, string> = {
  DIBUKA: "Dibuka",
  DITUTUP: "Ditutup",
};

/** Sesi yang didaftarkan admin. Tarikh (YYYY-MM-DD) hanya peringatan — admin tutup secara manual. */
export type SesiPss = {
  kod: string;
  tahun: number;
  pusingan: Pusingan;
  status: StatusSesi;
  tarikhMula: string | null;
  tarikhAkhir: string | null;
};

/** "2027-01-15" → "15/1/2027" (tanpa zon waktu). */
export function labelTarikh(t: string | null): string {
  if (!t) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  return m ? `${Number(m[3])}/${Number(m[2])}/${m[1]}` : t;
}

/** Hari ini waktu Malaysia (YYYY-MM-DD). */
export function hariIniMy(now = new Date()): string {
  return new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
}

/**
 * Bolehkah rekod sedia ada dikemas kini? Sesi dibuka: ya (kecuali disahkan). Sesi ditutup:
 * hanya jika PPD meminta pembetulan — supaya sekolah lewat masih boleh membaiki.
 */
export function bolehKemaskini(sesiDibuka: boolean, status: string): boolean {
  if (status === "DISAHKAN") return false;
  return sesiDibuka || status === "PERLU_PEMBETULAN";
}

export function isSesiSah(sesi: string): boolean {
  return huraiSesi(sesi) !== null;
}

/**
 * Draf pelayan dikongsi dengan jadual `kunjung_bantu_draf` (Kunjung Bantu DELIMa) — sesi
 * diawali "PSS:" supaya tidak bertembung dengan sesi DELIMa (cth. "2026-2027").
 */
export function sesiDrafPss(sesi: string): string {
  return `PSS:${sesi}`;
}

/* ------------------------------ Bahagian 1: Pengurusan ------------------------------ */

export const TAHAP = ["TIADA", "TIDAK_LENGKAP", "LENGKAP"] as const;
export type Tahap = (typeof TAHAP)[number];
export const LABEL_TAHAP: Record<Tahap, string> = {
  TIADA: "Tiada",
  TIDAK_LENGKAP: "Tidak Lengkap",
  LENGKAP: "Lengkap",
};

export type ItemPengurusan = { id: string; no: string; item: string };

export const ITEM_PENGURUSAN: ItemPengurusan[] = [
  {
    id: "1.1",
    no: "1.1",
    item: "Perancangan Tahunan (Pengenalan, Matlamat, Objektif, Aktiviti, Implikasi Kewangan, Carta Gantt)",
  },
  { id: "1.2", no: "1.2", item: "Fail 600-7/1/1: Jawatankuasa Pusat Sumber Sekolah" },
  { id: "1.3", no: "1.3", item: "Fail 600-7/1/2: Penggunaan Pusat Sumber Sekolah" },
  { id: "1.4", no: "1.4", item: "Fail 600-7/1/3: Rekod Pelupusan Bahan" },
  { id: "1.5", no: "1.5", item: "Fail 600-7/1/4: Pertandingan Pusat Sumber" },
  { id: "1.6", no: "1.6", item: "Fail 600-7/1/5: Perolehan Bahan Pusat Sumber" },
  { id: "1.7", no: "1.7", item: "Fail 600-7/1/6: Perolehan Secara Sumbangan/Hadiah" },
  { id: "1.8", no: "1.8", item: "Fail 600-7/1/7: Pelupusan Bahan Pusat Sumber" },
  { id: "1.9", no: "1.9", item: "Fail 600-7/1/8: Pengurusan Nadi Ilmu Amalan Membaca (NILAM)" },
  { id: "1.10", no: "1.10", item: "Fail Kuasa (mengandungi 15 bab)" },
  { id: "1.11", no: "1.11", item: "MyPortfolio / Job Description" },
  { id: "1.12", no: "1.12", item: "Rekod Pinjaman Bahan Murid" },
  { id: "1.13", no: "1.13", item: "Rekod Pinjaman Bahan Guru" },
  { id: "1.14", no: "1.14", item: "100% murid terlibat dalam NILAM" },
  {
    id: "1.15",
    no: "1.15",
    item: "Perekodan bacaan NILAM (semua bentuk perekodan bercetak atau digital yang bersesuaian diterima)",
  },
  { id: "1.16", no: "1.16", item: "GPM mengajar Literasi Maklumat (rujuk RPH)" },
  { id: "1.17", no: "1.17", item: "Pelibatan panitia dalam aktiviti Literasi Maklumat" },
  { id: "1.18", no: "1.18", item: "Saluran TV PSS" },
  { id: "1.19", no: "1.19", item: "Carta Organisasi TV PSS" },
  { id: "1.20", no: "1.20", item: "Studio / Bilik / Sudut TV PSS" },
  { id: "1.21", no: "1.21", item: "Peralatan rakaman" },
  { id: "1.22", no: "1.22", item: "Senarai penghasilan video" },
];
export const ID_PENGURUSAN = new Set(ITEM_PENGURUSAN.map((i) => i.id));

/* ------------------------------ Jawapan sekolah ------------------------------ */

export type JawapanPss = {
  pengurusan: Record<string, Tahap>;
  sistemAutomasi: "ADA" | "TIADA" | "";
  namaSistem: string;
  bilBuku: string;
  enrolmen: string;
  bahanTambahan: "YA" | "TIDAK" | "";
  tahunBahanTambahan: string;
  /** Ada Kelab TVPSS? "" = belum dijawab (rekod/draf sebelum soalan ini wujud). */
  adaKelabTvpss: "YA" | "TIDAK" | "";
  /** Penyelaras TVPSS: GPM (nama/telefon daripada Direktori) atau guru lain (diisi). "" = rekod lama. */
  penyelarasTvpss: "GPM" | "LAIN" | "";
  linkFb: string;
  linkYt: string;
  linkTt: string;
  /** Pautan tunggal daripada borang lama yang tidak dapat dikenal pasti medianya. */
  linkTvpss: string;
  /** Ditambah 25 Dis 2026 — rekod/draf terdahulu tiada medan ini (dibaca sebagai ""). */
  guruTvpss: string;
  telGuruTvpss: string;
  pasukanTvpss: string;
  catatan: string;
};

export const JAWAPAN_KOSONG: JawapanPss = {
  pengurusan: {},
  sistemAutomasi: "",
  namaSistem: "",
  bilBuku: "",
  enrolmen: "",
  bahanTambahan: "",
  tahunBahanTambahan: "",
  adaKelabTvpss: "",
  penyelarasTvpss: "",
  linkFb: "",
  linkYt: "",
  linkTt: "",
  linkTvpss: "",
  guruTvpss: "",
  telGuruTvpss: "",
  pasukanTvpss: "",
  catatan: "",
};

/** Media sosial TVPSS — satu medan setiap satu, semuanya pilihan. */
export const MEDIA_TVPSS = [
  { medan: "linkFb", label: "Facebook", contoh: "https://www.facebook.com/…", hos: /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/ },
  { medan: "linkYt", label: "YouTube", contoh: "https://www.youtube.com/@…", hos: /(^|\.)(youtube\.com|youtu\.be)$/ },
  { medan: "linkTt", label: "TikTok", contoh: "https://www.tiktok.com/@…", hos: /(^|\.)tiktok\.com$/ },
] as const;

type PautanTvpssMentah = Pick<JawapanPss, "linkFb" | "linkYt" | "linkTt" | "linkTvpss">;

/** Pindahkan pautan tunggal borang lama ke medan media yang sepadan (jika hosnya dikenali). */
export function agihPautanLama(p: PautanTvpssMentah): PautanTvpssMentah {
  if (!isPautan(p.linkTvpss)) return p;
  let hos = "";
  try {
    hos = new URL(p.linkTvpss.trim()).hostname.toLowerCase();
  } catch {
    return p;
  }
  const m = MEDIA_TVPSS.find((x) => x.hos.test(hos));
  return m && !p[m.medan] ? { ...p, [m.medan]: p.linkTvpss.trim(), linkTvpss: "" } : p;
}

/** Pautan TVPSS yang sah untuk paparan. */
export function senaraiPautanTvpss(p: PautanTvpssMentah): { label: string; url: string }[] {
  const q = agihPautanLama(p);
  return [
    ...MEDIA_TVPSS.map((m) => ({ label: m.label as string, url: q[m.medan].trim() })),
    { label: "Saluran", url: q.linkTvpss.trim() },
  ].filter((x) => isPautan(x.url));
}

/**
 * Penyelaras = GPM: nama daripada Direktori; telefon hanya disimpan dalam jawapan jika Direktori
 * tiada nombor GPM — supaya nombor dalam Direktori tidak terdedah melalui borang tanpa log masuk.
 */
export function tetapkanPenyelaras(
  j: JawapanPss,
  gpm: { nama: string; adaTelefon: boolean },
): JawapanPss {
  if (j.penyelarasTvpss !== "GPM") return j;
  return { ...j, guruTvpss: gpm.nama, telGuruTvpss: gpm.adaTelefon ? "" : j.telGuruTvpss };
}

export function isPautan(v: string): boolean {
  return /^https?:\/\/\S+\.\S+/i.test(v.trim());
}

function nomborBulat(v: string): number | null {
  const t = v.trim().replace(/[,\s]/g, "");
  if (!/^\d{1,7}$/.test(t)) return null;
  return Number(t);
}

export function bilBukuNombor(j: JawapanPss): number | null {
  return nomborBulat(j.bilBuku);
}
export function enrolmenNombor(j: JawapanPss): number | null {
  return nomborBulat(j.enrolmen);
}

/** Sasaran buku bagi setiap murid: SR 1:15, SM 1:20. */
export const SASARAN_NISBAH: Record<Peringkat, number> = { SR: 15, SM: 20 };

export type NisbahBuku = {
  bukuSeorang: number;
  sasaran: number;
  patuh: boolean;
};

/** Nisbah koleksi buku dikira automatik; null jika data belum lengkap. */
export function kiraNisbah(j: JawapanPss, peringkat: Peringkat | null): NisbahBuku | null {
  const buku = bilBukuNombor(j);
  const murid = enrolmenNombor(j);
  if (buku == null || murid == null || murid <= 0 || !peringkat) return null;
  const bukuSeorang = Math.round((buku / murid) * 10) / 10;
  const sasaran = SASARAN_NISBAH[peringkat];
  return { bukuSeorang, sasaran, patuh: buku / murid >= sasaran };
}

export function formatNisbah(n: NisbahBuku): string {
  return `1 : ${n.bukuSeorang.toLocaleString("ms-MY", { maximumFractionDigits: 1 })}`;
}

/** Bahagian kecuali Pengurusan — dipaparkan sebagai item semakan pegawai. */
export const ITEM_LAIN: { id: string; no: string; item: string }[] = [
  { id: "2", no: "2", item: "Sistem Automasi PSS" },
  { id: "3", no: "3", item: "Bahan Bacaan (bilangan buku, enrolmen, nisbah & bahan bacaan tambahan)" },
  { id: "4", no: "4", item: "TVPSS (penyelaras, Kelab TVPSS & media sosial)" },
  { id: "5", no: "5", item: "Gambar keseluruhan PSS" },
];

/** Semua item yang disemak pegawai (SAH / BAIKI). */
export const ITEM_SEMAK = [...ITEM_PENGURUSAN, ...ITEM_LAIN];
export const ID_ITEM_SEMAK = new Set(ITEM_SEMAK.map((i) => i.id));

/** Semak jawapan sebelum dihantar. `adaGambar` = gambar baharu atau gambar sedia ada; `gpmAdaTelefon` = Direktori ada telefon GPM. */
export function semakLengkapPss(
  j: JawapanPss,
  adaGambar: boolean,
  gpmAdaTelefon: boolean,
): string | null {
  for (const it of ITEM_PENGURUSAN) {
    if (!j.pengurusan[it.id]) {
      return `Sila pilih Tiada / Tidak Lengkap / Lengkap bagi item ${it.no} (${it.item}).`;
    }
  }
  if (!j.sistemAutomasi) return "Sila nyatakan sama ada PSS mempunyai sistem automasi.";
  if (j.sistemAutomasi === "ADA" && !j.namaSistem.trim()) return "Sila isi nama sistem automasi.";
  if (bilBukuNombor(j) == null) return "Sila isi bilangan buku PSS (nombor sahaja).";
  if (enrolmenNombor(j) == null || enrolmenNombor(j) === 0) {
    return "Sila isi enrolmen murid semasa (nombor sahaja).";
  }
  if (!j.bahanTambahan) return "Sila nyatakan status penerimaan bahan bacaan tambahan.";
  if (j.bahanTambahan === "YA" && !/^\d{4}$/.test(j.tahunBahanTambahan.trim())) {
    return "Sila isi tahun penerimaan bahan bacaan tambahan (cth. 2026).";
  }
  if (!j.penyelarasTvpss) return "Sila pilih Penyelaras TVPSS (GPM atau guru lain).";
  if (j.penyelarasTvpss === "LAIN" && !j.guruTvpss.trim()) return "Sila isi nama Penyelaras TVPSS.";
  if (
    (j.penyelarasTvpss === "LAIN" || !gpmAdaTelefon) &&
    !normalizeMalaysianMobile(j.telGuruTvpss)
  ) {
    return "Sila isi nombor telefon mudah alih Penyelaras TVPSS (cth. 0123456789).";
  }
  if (!j.adaKelabTvpss) return "Sila nyatakan sama ada sekolah mempunyai Kelab TVPSS.";
  if (j.adaKelabTvpss === "YA" && !j.pasukanTvpss.trim()) {
    return "Sila isi nama TVPSS (cth. TVPSS SKABC).";
  }
  for (const m of MEDIA_TVPSS) {
    if (j[m.medan].trim() && !isPautan(j[m.medan])) {
      return `Pautan ${m.label} TVPSS mesti bermula dengan https:// — atau kosongkan.`;
    }
  }
  if (!adaGambar) return "Sila muat naik 1 keping gambar keseluruhan PSS.";
  return null;
}

export function kiraLengkap(j: JawapanPss): { lengkap: number; jumlah: number } {
  let lengkap = 0;
  for (const it of ITEM_PENGURUSAN) if (j.pengurusan[it.id] === "LENGKAP") lengkap += 1;
  return { lengkap, jumlah: ITEM_PENGURUSAN.length };
}

/** Bersihkan jawapan daripada JSON (pelayan / draf / DB) — buang medan tidak dikenali. */
export function bersihJawapanPss(raw: unknown): JawapanPss {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const teks = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const pengurusan: Record<string, Tahap> = {};
  const p = (r.pengurusan && typeof r.pengurusan === "object" ? r.pengurusan : {}) as Record<
    string,
    unknown
  >;
  for (const it of ITEM_PENGURUSAN) {
    const v = p[it.id];
    if (typeof v === "string" && (TAHAP as readonly string[]).includes(v)) {
      pengurusan[it.id] = v as Tahap;
    }
  }
  const sa = r.sistemAutomasi;
  const bt = r.bahanTambahan;
  const sistemAutomasi = sa === "ADA" || sa === "TIADA" ? sa : "";
  const kt = r.adaKelabTvpss;
  const adaKelabTvpss = kt === "YA" || kt === "TIDAK" ? kt : "";
  const pt = r.penyelarasTvpss;
  const penyelarasTvpss = pt === "GPM" || pt === "LAIN" ? pt : "";
  const pautan = agihPautanLama({
    linkFb: teks(r.linkFb, 500),
    linkYt: teks(r.linkYt, 500),
    linkTt: teks(r.linkTt, 500),
    linkTvpss: teks(r.linkTvpss, 500),
  });
  const bahanTambahan = bt === "YA" || bt === "TIDAK" ? bt : "";
  return {
    pengurusan,
    sistemAutomasi,
    namaSistem: sistemAutomasi === "ADA" ? teks(r.namaSistem, 200) : "",
    bilBuku: teks(r.bilBuku, 12),
    enrolmen: teks(r.enrolmen, 12),
    bahanTambahan,
    tahunBahanTambahan: bahanTambahan === "YA" ? teks(r.tahunBahanTambahan, 4) : "",
    adaKelabTvpss,
    penyelarasTvpss,
    ...pautan,
    guruTvpss: teks(r.guruTvpss, 200),
    telGuruTvpss: displayMobile(teks(r.telGuruTvpss, 30)) || teks(r.telGuruTvpss, 15),
    // Tiada kelab = tiada nama TVPSS (nama yang sempat ditaip tidak disimpan).
    pasukanTvpss: adaKelabTvpss === "TIDAK" ? "" : teks(r.pasukanTvpss, 200),
    catatan: teks(r.catatan, 2000),
  };
}

/**
 * Draf pelayan boleh dibaca tanpa log masuk (sesiapa yang memilih sekolah itu), manakala nombor
 * telefon dalam Direktori dilindungi. Jadi telefon hanya kekal dalam draf peranti pengisi.
 */
export function tanpaTelefon(j: JawapanPss): JawapanPss {
  return { ...j, telGuruTvpss: "" };
}

/* ------------------------------ Semakan & status ------------------------------ */

export type StatusSemakItem = "SAH" | "BAIKI";
export type SemakanItem = { status: StatusSemakItem | null; catatan: string };
export type Semakan = Record<string, SemakanItem>;

export type StatusRekod = "DIHANTAR" | "PERLU_PEMBETULAN" | "DISAHKAN";

export function isStatusRekod(v: string): v is StatusRekod {
  return v === "DIHANTAR" || v === "PERLU_PEMBETULAN" || v === "DISAHKAN";
}

export function itemPerluBaiki(semakan: Semakan): string[] {
  return ITEM_SEMAK.filter((it) => semakan[it.id]?.status === "BAIKI").map((it) => it.id);
}
