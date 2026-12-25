/**
 * Panduan PSS / GPM — indeks bahan rujukan JPN Perak (PERAK DRIFT, kluster Pusat Sumber).
 * Fail kekal dalam Drive JPN; di sini hanya tajuk + pautan (tiada DB, tiada egress).
 * `item` = nombor item Kunjung Bantu PSS (`ITEM_PENGURUSAN`) → sauh `#item-1-2` dan pautan
 * "Contoh & panduan" pada borang. Disemak 2026-12-24: semua pautan terbuka tanpa log masuk.
 *
 * Fail tulen — selamat diimport komponen klien.
 */

export const LALUAN_PANDUAN_PSS = "/resources/panduan-pss";
export const TAJUK_PANDUAN_PSS = "Panduan PSS / GPM";
export const HURAIAN_PANDUAN_PSS =
  "Modul, pekeliling, senarai semak dan contoh fail Pusat Sumber Sekolah daripada JPN Perak.";

export type JenisBahan = "PDF" | "Word" | "Dokumen" | "Helaian" | "Slaid" | "Video";
export type BahanPss = { tajuk: string; jenis: JenisBahan; url: string; tahun?: number };
export type KumpulanPss = { tajuk: string; item?: string[]; bahan: BahanPss[] };
export type SeksyenPss = { id: string; tajuk: string; nota?: string; kumpulan: KumpulanPss[] };

const fail = (id: string) => `https://drive.google.com/file/d/${id}/view`;
const dok = (id: string) => `https://docs.google.com/document/d/${id}/edit`;
const helaian = (id: string) => `https://docs.google.com/spreadsheets/d/${id}/edit`;

export const SEKSYEN_PANDUAN_PSS: SeksyenPss[] = [
  {
    id: "modul",
    tajuk: "Modul & panduan",
    kumpulan: [
      {
        tajuk: "Modul utama",
        bahan: [
          { tajuk: "Buku Panduan Pengurusan Pusat Sumber Sekolah Abad 21", jenis: "PDF", url: fail("1mFM_hNkvOT00OldOdf4qWqpvw_vVc5fa") },
          { tajuk: "Panduan Pengurusan PSS untuk GPM", jenis: "PDF", url: fail("12E9cH9fqfS7v-RUx3S7bo_oyezZKUHBd") },
          { tajuk: "Modul Khidmat Bantu Pusat Sumber Sekolah", jenis: "PDF", url: fail("1JsjFefhbfEJaQR6mcVUmnA33FeCpqfJt") },
          { tajuk: "Garis Panduan Pemilihan dan Pembinaan Koleksi PSS", jenis: "PDF", url: fail("1iqQItExYsIVsNuVf1G7B7oDJeIbX4INQ") },
        ],
      },
      {
        tajuk: "Jadual waktu GPM",
        bahan: [
          { tajuk: "Cadangan pengurusan dan pentadbiran (jadual waktu GPM)", jenis: "PDF", url: fail("1r04fO7SwBZT4DZ_9cnLyJL5ozCuWqmQe") },
          { tajuk: "Jadual waktu peribadi GPM", jenis: "PDF", url: fail("1mKrJQmF_EvmUenu4RW5gTbNlEbOVgusV") },
        ],
      },
      {
        tajuk: "Video tutorial",
        bahan: [
          { tajuk: "Cara susunan buku", jenis: "Video", url: fail("1SFf1IjyVqcNt8q1B9o238FKoeLrK9hNA") },
          { tajuk: "Proses teknik buku — bahagian 1", jenis: "Video", url: fail("1ZxlUfRu9xafMqC98vdUMuf81TRuPfw_z") },
          { tajuk: "Proses teknik buku — bahagian 2", jenis: "Video", url: fail("1ytuO8F_3yEhdqv8QNMXJ-9i9kOAk1q9z") },
          { tajuk: "Rekod daftar perolehan buku", jenis: "Video", url: fail("12iy90HtC2gJnzSYj3tMHtE5rv4jNq168") },
        ],
      },
    ],
  },
  {
    id: "pekeliling",
    tajuk: "Pekeliling & surat siaran",
    nota: "Koleksi rujukan JPN mengikut tahun dikeluarkan. Sebahagiannya sudah lama — semak dengan USTP sama ada masih berkuat kuasa sebelum dijadikan asas tindakan.",
    kumpulan: [
      {
        tajuk: "PSS & GPM",
        bahan: [
          { tajuk: "Galakan pelaksanaan TV Pusat Sumber Sekolah (TV PSS)", tahun: 2021, jenis: "PDF", url: fail("13PhO19Fn5bc5i_LsRoyciryK-pIOLFgS") },
          { tajuk: "SPI waktu mengajar GPM dan GPB", tahun: 2005, jenis: "PDF", url: fail("1FcZbQbi5lD2NVsQk0QbWg4RLPlJfzj8E") },
          { tajuk: "SPI Pusat Sumber Sekolah", tahun: 2000, jenis: "PDF", url: fail("17CPdwIh4CHJyn7w1NpbvpKIxMmVMrX-4") },
        ],
      },
      {
        tajuk: "NILAM & galakan membaca",
        bahan: [
          { tajuk: "Surat IQNILAM", tahun: 2021, jenis: "PDF", url: fail("1aHFi-a2C3s65vs8aqe0Up9lLdY8mXanw") },
          { tajuk: "Surat pelaksanaan Program NILAM", tahun: 2019, jenis: "PDF", url: fail("1ktPLpjt-F5bY8m55v1mS9VtZ4l40scSF") },
          { tajuk: "SPI NILAM dan gerakan membaca", tahun: 2005, jenis: "PDF", url: fail("1qVS2u4Pjw02-pOrSoJ3ZAdHATAeA9q6t") },
          { tajuk: "SPI gerakan membaca melalui Persatuan Perpustakaan", tahun: 2001, jenis: "PDF", url: fail("13xO09Qci2IqgiZY5CbxdZQfMPLG8_J44") },
          { tajuk: "SPI program membina tabiat membaca", tahun: 1998, jenis: "PDF", url: fail("1dE-2ZD6cRAP0DaDLsrEvHqA93XpnGjhL") },
        ],
      },
      {
        tajuk: "Kewangan & dasar",
        bahan: [
          { tajuk: "Surat Pekeliling Kewangan Bil. 1/2021 — Peruntukan Bantuan Persekolahan Umum KPM", tahun: 2021, jenis: "PDF", url: fail("18ZB9YqhWbjoIugHk5_5Cyx800gtR41eJ") },
          { tajuk: "Surat Siaran Bil. 5/2011 — Garis panduan pelaksanaan MBMMBI", tahun: 2011, jenis: "PDF", url: fail("1vvekhfOepHAYKBtdhVYJsPrCZ-mavNjV") },
          { tajuk: "Surat pindaan bantuan per kapita", tahun: 2004, jenis: "PDF", url: fail("1n410YJE6q9SGndtRJhT3U2Gq4-Esu0-s") },
        ],
      },
    ],
  },
  {
    id: "fail-pss",
    tajuk: "Fail pengurusan PSS",
    nota: "Contoh boleh dimuat turun atau disalin, kemudian disesuaikan dengan sekolah anda.",
    kumpulan: [
      {
        tajuk: "Fail 600-7/1/1 — Jawatankuasa PSS",
        item: ["1.2"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/1", jenis: "Word", url: fail("1b7oAoL12ZDw_0xHNEiC24VGIExEoKP0H") },
          { tajuk: "Carta organisasi PSS", jenis: "Word", url: fail("15UHFL02UlS-rmiNkSm0jl5YHIOzX2yMP") },
          { tajuk: "Carta organisasi pengawas PSS", jenis: "Word", url: fail("1yCLeWh87xGdR8vzjXTR8cUSuUbAccmyi") },
        ],
      },
      {
        tajuk: "Fail 600-7/1/2 — Penggunaan PSS",
        item: ["1.3"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/2", jenis: "Word", url: fail("1j3BSEMgoCGQxnQOGO-odkd5ATyAJ4UrS") },
          { tajuk: "Contoh rekod penggunaan", jenis: "Dokumen", url: dok("1u0Ih_UYxscpJTGvso_BzMQ6WylgrvJgpD_1PEiQqias") },
        ],
      },
      {
        tajuk: "Fail 600-7/1/3 — Rekod pelupusan bahan",
        item: ["1.4"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/3", jenis: "Word", url: fail("13YIvcv3Fid_vNlWG3pLEJ5fQ_LCqN7at") },
          { tajuk: "Pelupusan buku Pusat Sumber Sekolah", jenis: "Word", url: fail("1Ni92XbrD_68VR_RvLke16PoPDDJ17oFr") },
          { tajuk: "Pilih buang / pelupusan", jenis: "Slaid", url: fail("1nBfs7-3Q3ERWtRy0z-R7t83Qw7W2UOKh") },
        ],
      },
      {
        tajuk: "Fail 600-7/1/4 — Pertandingan Pusat Sumber",
        item: ["1.5"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/4", jenis: "Word", url: fail("1mgcFhO50gvcx8ZUp8_Un3e51gTmwujgn") },
          { tajuk: "Format laporan sekolah", jenis: "Word", url: fail("10xw3thhOHiKUs8Gs2Qj9oWvM7GGi5lMG") },
        ],
      },
      {
        tajuk: "Fail 600-7/1/5 — Perolehan bahan",
        item: ["1.6"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/5", jenis: "Word", url: fail("1bPA8SmuEliLrq1-UaCByKoWXg-jCJoeo") },
          { tajuk: "Analisis stok perolehan buku ikut kelas buku", jenis: "Dokumen", url: dok("1AnQM2Z0dG6iteVCCZIrf69FodmV7gmdRdG221uIe-JQ") },
          { tajuk: "Analisis stok perolehan bahan bukan buku ikut kelas buku", jenis: "Dokumen", url: dok("13BMpIyrUzws5cJN0E2uEmbRMv68h_D4_UZcx-S6f1pM") },
        ],
      },
      {
        tajuk: "Fail 600-7/1/6 — Perolehan sumbangan / hadiah",
        item: ["1.7"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/6", jenis: "Word", url: fail("1Sp3Kt5hBGuW73mgbaSOdERPo9Oa3KdVi") },
        ],
      },
      {
        tajuk: "Fail 600-7/1/7 — Pelupusan bahan",
        item: ["1.8"],
        bahan: [
          { tajuk: "Senarai semak Fail 600-7/1/7", jenis: "Word", url: fail("188Lsx0MWKnhr5R-dPWpT2hrx-DT0AixM") },
        ],
      },
      {
        tajuk: "Fail Kuasa (15 bab)",
        item: ["1.10"],
        bahan: [
          { tajuk: "Templat Fail Kuasa PSS", jenis: "Dokumen", url: dok("15Ma3vb7KKdhcGzPHo34-tngf6ek9wpJFIRJ4XeK2Mls") },
          { tajuk: "Fail Kuasa PSS", jenis: "Word", url: fail("1EcBrMST7_-wzGm3VorlP1ABqcH3m3fKo") },
          { tajuk: "Fail Kuasa PSS (cetakan)", jenis: "PDF", url: fail("1C0T1ahj5ULK2IpTooI1IAUwKHQwaP2K-") },
        ],
      },
      {
        tajuk: "MyPortfolio / tugas GPM",
        item: ["1.11"],
        bahan: [
          { tajuk: "Indeks perincian tugas GPM", jenis: "PDF", url: fail("1JHZ_SKN7g9Ji3IIXRwWXPkezTyJ_is7G") },
        ],
      },
      {
        tajuk: "Rekod pinjaman murid",
        item: ["1.12"],
        bahan: [
          { tajuk: "Rekod pinjaman bahan bukan buku (murid)", jenis: "Word", url: fail("1Z2esZkcs8k1qtreisvCW5I9qO9-adkoq") },
        ],
      },
    ],
  },
  {
    id: "nilam",
    tajuk: "NILAM",
    kumpulan: [
      {
        tajuk: "Pengurusan & rekod NILAM",
        item: ["1.9", "1.14", "1.15"],
        bahan: [
          { tajuk: "Senarai semak NILAM", jenis: "Word", url: fail("1pzYgph1e239yNT5fuySC51kKBJMCUC-s") },
          { tajuk: "Borang rekod NILAM (murid, guru kelas, GPM)", jenis: "Helaian", url: helaian("1YUXXQm3r9mtRk1Iep0snX9VSlkgzTIWn4XSyMN7-dcM") },
          { tajuk: "Kempen galakan membaca", jenis: "PDF", url: fail("1hkvPJ21O1EPSimc4HJ2vEa9q1ksKRF5V") },
        ],
      },
    ],
  },
  {
    id: "literasi",
    tajuk: "Literasi Maklumat",
    kumpulan: [
      {
        tajuk: "GPM mengajar Literasi Maklumat",
        item: ["1.16"],
        bahan: [
          { tajuk: "Senarai semak Literasi Maklumat", jenis: "Dokumen", url: dok("1Y6s0O_ynVTCLpYpawigwF8euHigObOoxNzjjcBtZtXQ") },
          { tajuk: "Rekod kerja Bidang C — Galakan Membaca & Literasi Maklumat", jenis: "Dokumen", url: dok("1gTHfYBXWjcz5OIX7_3wp2fGe9c8KoOx7XqRiCd3jp-g") },
        ],
      },
      {
        tajuk: "Pelibatan panitia",
        item: ["1.17"],
        bahan: [
          { tajuk: "Senarai semak program / aktiviti Literasi Maklumat", jenis: "Dokumen", url: dok("1czPONeSiaO4oarRWsLKisgn0V9fPxpB5_c2sVMUwdt0") },
        ],
      },
    ],
  },
  {
    id: "tv-pss",
    tajuk: "TV PSS",
    kumpulan: [
      {
        tajuk: "Saluran TV PSS",
        item: ["1.18"],
        bahan: [
          { tajuk: "Contoh fail saluran TV PSS", jenis: "Dokumen", url: dok("16qEQad4Cdcy8xWO4zNAlDanuJjBQGG-aqjSCjt3UBfU") },
          { tajuk: "Kit TV PSS Kebangsaan", jenis: "PDF", url: fail("10Be08FMAvgEEUlz49HVV7t-9t1drL471") },
        ],
      },
      {
        tajuk: "Organisasi TV PSS",
        item: ["1.19"],
        bahan: [
          { tajuk: "Carta organisasi TV PSS", jenis: "Dokumen", url: dok("1-9TztPnDUJ5-m0lQoYyAiM0jG6PDDb0u5yiMP1VzEzI") },
          { tajuk: "Senarai tugas guru penyelaras TV PSS", jenis: "Dokumen", url: dok("1wj6ud3CCyh7bINSwm-fwv_YELm9pbvdsKW4U9d8OJh4") },
        ],
      },
      {
        tajuk: "Studio, peralatan & senarai video",
        item: ["1.20", "1.21", "1.22"],
        bahan: [
          { tajuk: "Senarai semak fail studio / sudut TV PSS", jenis: "Dokumen", url: dok("1wsPni1LcmGls4v3WrW9KMJxYK5KeMRZ05R5lKx2ehNo") },
          { tajuk: "Contoh kertas kerja penubuhan studio TV PSS", jenis: "Dokumen", url: dok("1MGZQ83KtUzk8rXzb1AZAeYYUCQ7dTAoBfZM7OqgBoKk") },
        ],
      },
    ],
  },
];

/** Dokumen TV PSS — turut dipaparkan dalam Bahagian 4 (TVPSS) borang Kunjung Bantu PSS. */
export const BAHAN_TVPSS: BahanPss[] =
  SEKSYEN_PANDUAN_PSS.find((s) => s.id === "tv-pss")?.kumpulan.flatMap((k) => k.bahan) ?? [];

/** Halaman asal JPN Perak. */
export const PAUTAN_JPN_PSS: Array<{ tajuk: string; hurai: string; url: string }> = [
  {
    tajuk: "Kluster Pusat Sumber",
    hurai: "Kit GPM, instrumen dan kursus GPM.",
    url: "https://sites.google.com/moe-dl.edu.my/perakdrift/kluster/pusat-sumber",
  },
  {
    tajuk: "Kluster Pendigitalan",
    hurai: "Kit GPB/ICT, pensijilan dan data DELIMa.",
    url: "https://sites.google.com/moe-dl.edu.my/perakdrift/kluster/pendigitalan",
  },
  {
    tajuk: "Kluster Media",
    hurai: "TV PSS, bual bicara dan buletin.",
    url: "https://sites.google.com/moe-dl.edu.my/perakdrift/kluster/media",
  },
  {
    tajuk: "Folder Kit Instrumen PSS",
    hurai: "Semua fail asal dalam Google Drive JPN.",
    url: "https://drive.google.com/drive/folders/1opov2d5EedvuCzZC_YmsFNP17LB8fJxJ",
  },
];

export const BILANGAN_BAHAN_PSS = SEKSYEN_PANDUAN_PSS.reduce(
  (n, s) => n + s.kumpulan.reduce((m, k) => m + k.bahan.length, 0),
  0,
);

const ITEM_ADA_PANDUAN = new Set(
  SEKSYEN_PANDUAN_PSS.flatMap((s) => s.kumpulan.flatMap((k) => k.item ?? [])),
);

/** "1.10" → "item-1-10" (id sauh HTML). */
export function sauhItemPss(item: string): string {
  return `item-${item.replace(".", "-")}`;
}

/** Pautan panduan bagi satu item instrumen; null jika JPN belum sediakan contoh. */
export function pautanPanduanItem(item: string): string | null {
  return ITEM_ADA_PANDUAN.has(item) ? `${LALUAN_PANDUAN_PSS}#${sauhItemPss(item)}` : null;
}
