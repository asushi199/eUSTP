import "server-only";

import { desc, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, LONG_REVALIDATE_S } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import {
  PSS_DIMENSI_OPTIONS,
  PSS_TOTAL_SEKOLAH,
  pssDimensiLabel,
} from "@/lib/laporan/pss-options";
import { laporanPss } from "@/lib/schema";
import type { ArchiveSchoolRow } from "./dpd-arkib";
import { PSS_ARKIB, PSS_ARKIB_YEARS } from "./pss-arkib";
import type { BreakdownPoint, MonthPoint, StatKpi } from "./types";
import { BULAN_PENDEK } from "./year";

/**
 * Statistik Laporan PSS:
 * - Tahun 2026 menggunakan arkib statik (Looker Studio, 0 egress DB; tiada data 2025).
 * - Mulai 2027, statistik dikira terus daripada jadual laporan_pss + unstable_cache
 *   (tag: CACHE_TAGS.laporanPss; dibatalkan serta-merta setiap hantaran/padam).
 */

export const PSS_LIVE_START_YEAR = 2027;

export type PssSummary = {
  jumlahLaporan: number;
  bilSekolahAktif: number;
  bulanTertinggi: { bulan: string; jumlah: number } | null;
};

export type PssDimensiCardData = {
  kod: string;
  label: string;
  jumlah: number;
  sharePct: number;
};

export type PssAnalisisData = {
  tahun: number;
  sumber: "arkib" | "langsung";
  dikemaskiniPada: string | null;
  jumlahLaporan: number;
  jumlahSekolahAktif: number;
  jumlahSekolahDaerah: number;
  bulanTertinggi: { bulan: string; jumlah: number } | null;
  dimensiUtama: PssDimensiCardData | null;
  dimensi: PssDimensiCardData[];
  bulanan: MonthPoint[];
  sekolah: ArchiveSchoolRow[];
};

function buildPeakMonth(counts: readonly number[]): { bulan: string; jumlah: number } | null {
  let maxVal = 0;
  let maxIdx = -1;
  counts.forEach((n, idx) => {
    if (n > maxVal) {
      maxVal = n;
      maxIdx = idx;
    }
  });
  return maxIdx >= 0 ? { bulan: BULAN_PENDEK[maxIdx]!, jumlah: maxVal } : null;
}

function buildDimensiCards(
  total: number,
  countsByKod: Map<string, number>,
): PssDimensiCardData[] {
  return PSS_DIMENSI_OPTIONS.map((d) => {
    const jumlah = countsByKod.get(d.kod) ?? 0;
    return {
      kod: d.kod,
      label: d.label,
      jumlah,
      sharePct: total > 0 ? Math.round((jumlah / total) * 1000) / 10 : 0,
    };
  });
}

const getLivePssYearsCached = unstable_cache(
  async (): Promise<number[]> => {
    const rows = await db
      .select({
        tahun: sql<number>`distinct extract(year from ${laporanPss.tarikhMula})::int`,
      })
      .from(laporanPss)
      .where(sql`extract(year from ${laporanPss.tarikhMula}) >= ${PSS_LIVE_START_YEAR}`)
      .orderBy(sql`extract(year from ${laporanPss.tarikhMula})::int desc`);
    return rows.map((r) => r.tahun);
  },
  ["laporan-pss:live-years"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.laporanPss] },
);

/** Senarai tahun tersedia untuk tab Analisis PSS (menurun: terkini dahulu). */
export async function getPssAvailableYears(): Promise<number[]> {
  const liveYears = await getLivePssYearsCached().catch(() => []);
  const set = new Set<number>([...PSS_ARKIB_YEARS, ...liveYears]);
  return [...set].sort((a, b) => b - a);
}

const getPssLiveAnalisisCached = unstable_cache(
  async (year: number): Promise<PssAnalisisData> => {
    const yearCond = sql`extract(year from ${laporanPss.tarikhMula}) = ${year}`;
    const [dimRows, monthRows, schoolRows] = await Promise.all([
      db
        .select({
          dimensi: laporanPss.dimensi,
          jumlah: sql<number>`count(*)::int`,
        })
        .from(laporanPss)
        .where(yearCond)
        .groupBy(laporanPss.dimensi),
      db
        .select({
          bulan: sql<number>`extract(month from ${laporanPss.tarikhMula})::int`,
          jumlah: sql<number>`count(*)::int`,
        })
        .from(laporanPss)
        .where(yearCond)
        .groupBy(sql`extract(month from ${laporanPss.tarikhMula})`),
      db
        .select({
          code: laporanPss.schoolCode,
          name: laporanPss.schoolName,
          jumlah: sql<number>`count(*)::int`,
        })
        .from(laporanPss)
        .where(yearCond)
        .groupBy(laporanPss.schoolCode, laporanPss.schoolName)
        .orderBy(sql`count(*) desc`, laporanPss.schoolCode),
    ]);

    let total = 0;
    const byKod = new Map<string, number>();
    for (const r of dimRows) {
      total += r.jumlah;
      const k = r.dimensi.trim().toUpperCase();
      if (k) byKod.set(k, (byKod.get(k) ?? 0) + r.jumlah);
    }

    const monthCounts = Array<number>(12).fill(0);
    for (const m of monthRows) {
      if (m.bulan >= 1 && m.bulan <= 12) monthCounts[m.bulan - 1] = m.jumlah;
    }

    const dimensi = buildDimensiCards(total, byKod);
    const utama = [...dimensi].sort((a, b) => b.jumlah - a.jumlah)[0];

    return {
      tahun: year,
      sumber: "langsung",
      dikemaskiniPada: null,
      jumlahLaporan: total,
      jumlahSekolahAktif: schoolRows.length,
      jumlahSekolahDaerah: PSS_TOTAL_SEKOLAH,
      bulanTertinggi: buildPeakMonth(monthCounts),
      dimensiUtama: utama && utama.jumlah > 0 ? utama : null,
      dimensi,
      bulanan: BULAN_PENDEK.map((bulan, i) => ({ bulan, jumlah: monthCounts[i] ?? 0 })),
      sekolah: schoolRows,
    };
  },
  ["laporan-pss:analisis"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.laporanPss] },
);

/** Analisis penuh Laporan PSS untuk tahun diberi (arkib statik atau DB dicache). */
export async function getPssAnalisis(year: number): Promise<PssAnalisisData> {
  const archive = PSS_ARKIB[year];
  if (archive) {
    const byKod = new Map(archive.dimensi.map((d) => [d.kod, d.jumlah]));
    const dimensi = buildDimensiCards(archive.jumlahLaporan, byKod);
    const utama = [...dimensi].sort((a, b) => b.jumlah - a.jumlah)[0];
    return {
      tahun: archive.tahun,
      sumber: "arkib",
      dikemaskiniPada: archive.dikemaskiniPada,
      jumlahLaporan: archive.jumlahLaporan,
      jumlahSekolahAktif: archive.jumlahSekolahAktif,
      jumlahSekolahDaerah: archive.jumlahSekolahDaerah,
      bulanTertinggi: buildPeakMonth(archive.bulanan),
      dimensiUtama: utama && utama.jumlah > 0 ? utama : null,
      dimensi,
      bulanan: BULAN_PENDEK.map((bulan, i) => ({ bulan, jumlah: archive.bulanan[i] ?? 0 })),
      sekolah: [...archive.sekolah],
    };
  }
  return getPssLiveAnalisisCached(year);
}

export async function getPssSummary(year?: number): Promise<PssSummary> {
  const targetYear = year ?? Math.max(...(await getPssAvailableYears()));
  const a = await getPssAnalisis(targetYear);
  return {
    jumlahLaporan: a.jumlahLaporan,
    bilSekolahAktif: a.jumlahSekolahAktif,
    bulanTertinggi: a.bulanTertinggi,
  };
}

export async function getPssKpiTiles(year?: number): Promise<StatKpi[]> {
  const s = await getPssSummary(year);
  return [
    { label: "Jumlah Laporan PSS", value: s.jumlahLaporan },
    { label: "Sekolah Terlibat", value: s.bilSekolahAktif },
    { label: s.bulanTertinggi ? `Bulan Tertinggi (${s.bulanTertinggi.bulan})` : "Bulan Tertinggi", value: s.bulanTertinggi?.jumlah ?? 0 },
  ];
}

export async function getPssMonthly(year: number): Promise<MonthPoint[]> {
  return (await getPssAnalisis(year)).bulanan;
}

export async function getPssByDimensi(year?: number): Promise<BreakdownPoint[]> {
  const targetYear = year ?? Math.max(...(await getPssAvailableYears()));
  const a = await getPssAnalisis(targetYear);
  return a.dimensi.map((d) => ({ label: pssDimensiLabel(d.kod), jumlah: d.jumlah }));
}

export type PssListItem = {
  id: number;
  tarikhMula: string;
  schoolCode: string;
  schoolName: string;
  namaProgram: string;
  dimensi: string;
};

/** Senarai awam laporan PSS — dicache. */
export const listPssPublic = unstable_cache(
  async (page: number, perPage = 20, year?: number) => {
    const safePage = Math.max(1, page);
    const offset = (safePage - 1) * perPage;
    const cond = year != null ? sql`extract(year from ${laporanPss.tarikhMula}) = ${year}` : sql`true`;
    const [items, [{ total }]] = await Promise.all([
      db
        .select({
          id: laporanPss.id,
          tarikhMula: laporanPss.tarikhMula,
          schoolCode: laporanPss.schoolCode,
          schoolName: laporanPss.schoolName,
          namaProgram: laporanPss.namaProgram,
          dimensi: laporanPss.dimensi,
        })
        .from(laporanPss)
        .where(cond)
        .orderBy(desc(laporanPss.tarikhMula), desc(laporanPss.id))
        .limit(perPage)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(laporanPss).where(cond),
    ]);
    return { items: items as PssListItem[], total, perPage };
  },
  ["laporan-pss:list-public"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.laporanPss] },
);
