/**
 * Tag cache data (Next Data Cache / `unstable_cache`) — satu sumber kebenaran.
 *
 * Cache panjang (24 jam) + dibatalkan bila data berubah. Laluan pembatalan:
 *  - server action / publish dalam aplikasi → `revalidateTag(tag)` terus;
 *  - skrip import (`npm run db:import-*`) → POST `/api/revalidate` (scripts/lib/revalidate-site.ts);
 *  - ubah terus dalam Supabase / skrip tanpa cangkuk → butang "Kosongkan cache" di
 *    `/admin/backup` atau `npm run cache:clear`.
 * Fail ini bebas `server-only` supaya boleh diimport oleh route handler & action.
 */
export const CACHE_TAGS = {
  /** Ringkasan CoE Analytics + tebus buku halaman utama (data import bulanan). */
  home: "home",
  /** Modul Perkhidmatan halaman utama (tempahan, Khidmat Bantu, pinjaman — TTL pendek). */
  perkhidmatan: "home-perkhidmatan",
  ains: "ains",
  direktori: "direktori",
  resources: "resources-cards",
  media: "media-cards",
  /** Senarai TVPSS (nama pasukan & pautan daripada Kunjung Bantu PSS). */
  tvpss: "tvpss",
  /** Alat Maklum Balas Sekolah: definisi borang + senarai sekolah sudah hantar (tag per borang juga). */
  maklumBalas: "maklum-balas",
  /** Laporan DPD (statistik & senarai awam 2027+). */
  laporanDpd: "laporan-dpd",
  /** Laporan PSS (statistik & senarai awam 2027+). */
  laporanPss: "laporan-pss",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

export const ALL_CACHE_TAGS: CacheTag[] = Object.values(CACHE_TAGS);

/** Data yang hanya berubah melalui import/aksi admin: 24 jam sebagai jaring keselamatan. */
export const LONG_REVALIDATE_S = 24 * 60 * 60;
