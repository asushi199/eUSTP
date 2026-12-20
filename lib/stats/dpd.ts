import "server-only";

import { desc, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, LONG_REVALIDATE_S } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import {
  DPD_TERAS_TREE,
  DPD_TOTAL_SEKOLAH,
  type DpdTerasOption,
} from "@/lib/laporan/dpd-options";
import { laporanDpd } from "@/lib/schema";
import { DPD_ARKIB, DPD_ARKIB_YEARS, type ArchiveSchoolRow } from "./dpd-arkib";
import type { BreakdownPoint, MonthPoint, StatKpi } from "./types";
import { BULAN_PENDEK } from "./year";

/**
 * Statistik Laporan DPD:
 * - Tahun 2025 & 2026 menggunakan arkib statik (Looker Studio, 0 egress DB).
 * - Mulai 2027, statistik dikira terus daripada jadual laporan_dpd + unstable_cache
 *   (tag: CACHE_TAGS.laporanDpd; dibatalkan serta-merta setiap hantaran/padam).
 */

export const DPD_LIVE_START_YEAR = 2027;

export type DpdSummary = {
  jumlahProgram: number;
  bilMurid: number;
  bilPendidik: number;
  bilPemimpin: number;
  bilSwasta: number;
  jumlahSekolahAktif: number;
};

export type DpdTerasCardData = {
  kod: DpdTerasOption["kod"];
  shortLabel: string;
  tajuk: string;
  kpiLabel: string;
  kpiUnit: string;
  kpiValue: number;
  program: number;
  sharePct: number;
};

export type DpdAnalisisData = {
  tahun: number;
  sumber: "arkib" | "langsung";
  dikemaskiniPada: string | null;
  jumlahProgram: number;
  jumlahSekolahAktif: number;
  jumlahSekolahDaerah: number;
  jumlahPenglibatan: number;
  bulanTertinggi: { bulan: string; jumlah: number } | null;
  teras: DpdTerasCardData[];
  bulanan: MonthPoint[];
  bandingTahun: number | null;
  bandingBulanan: number[] | null;
  bandingJumlahProgram: number | null;
  sekolah: ArchiveSchoolRow[];
};

function terasKodFromRow(terasKod: string, terasText: string): string {
  const k = terasKod.trim().toUpperCase();
  if (/^TERAS [1-6]$/.test(k)) return k;
  const m = terasText.match(/teras\s*:?\s*([1-6])/i);
  return m ? `TERAS ${m[1]}` : "";
}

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

function buildTerasCards(
  totalPrograms: number,
  byKod: Map<string, { program: number; kpiValue: number }>,
): DpdTerasCardData[] {
  return DPD_TERAS_TREE.map((t) => {
    const stat = byKod.get(t.kod) ?? { program: 0, kpiValue: 0 };
    return {
      kod: t.kod,
      shortLabel: t.shortLabel,
      tajuk: t.tajuk,
      kpiLabel: t.kpiLabel,
      kpiUnit: t.kpiUnit,
      kpiValue: stat.kpiValue,
      program: stat.program,
      sharePct: totalPrograms > 0 ? Math.round((stat.program / totalPrograms) * 1000) / 10 : 0,
    };
  });
}

function sumPenglibatan(cards: DpdTerasCardData[]): number {
  return cards
    .filter((c) => c.kod === "TERAS 1" || c.kod === "TERAS 2" || c.kod === "TERAS 3" || c.kod === "TERAS 6")
    .reduce((sum, c) => sum + c.kpiValue, 0);
}

const getLiveDpdYearsCached = unstable_cache(
  async (): Promise<number[]> => {
    const rows = await db
      .select({
        tahun: sql<number>`distinct extract(year from ${laporanDpd.tarikh})::int`,
      })
      .from(laporanDpd)
      .where(sql`extract(year from ${laporanDpd.tarikh}) >= ${DPD_LIVE_START_YEAR}`)
      .orderBy(sql`extract(year from ${laporanDpd.tarikh})::int desc`);
    return rows.map((r) => r.tahun);
  },
  ["laporan-dpd:live-years"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.laporanDpd] },
);

/** Senarai tahun tersedia untuk tab Analisis DPD (menurun: terkini dahulu). */
export async function getDpdAvailableYears(): Promise<number[]> {
  const liveYears = await getLiveDpdYearsCached().catch(() => []);
  const set = new Set<number>([...DPD_ARKIB_YEARS, ...liveYears]);
  return [...set].sort((a, b) => b - a);
}

const getDpdLiveAnalisisCached = unstable_cache(
  async (year: number): Promise<DpdAnalisisData> => {
    const yearCond = sql`extract(year from ${laporanDpd.tarikh}) = ${year}`;
    const [terasRows, monthRows, schoolRows] = await Promise.all([
      db
        .select({
          terasKod: laporanDpd.terasKod,
          teras: laporanDpd.teras,
          jumlah: sql<number>`count(*)::int`,
          murid: sql<number>`coalesce(sum(${laporanDpd.bilMurid}), 0)::int`,
          guru: sql<number>`coalesce(sum(${laporanDpd.bilGuru}), 0)::int`,
          pentadbir: sql<number>`coalesce(sum(${laporanDpd.bilPentadbir}), 0)::int`,
          swasta: sql<number>`coalesce(sum(${laporanDpd.bilSwasta}), 0)::int`,
        })
        .from(laporanDpd)
        .where(yearCond)
        .groupBy(laporanDpd.terasKod, laporanDpd.teras),
      db
        .select({
          bulan: sql<number>`extract(month from ${laporanDpd.tarikh})::int`,
          jumlah: sql<number>`count(*)::int`,
        })
        .from(laporanDpd)
        .where(yearCond)
        .groupBy(sql`extract(month from ${laporanDpd.tarikh})`),
      db
        .select({
          code: sql<string>`coalesce(${laporanDpd.schoolCode}, '')`,
          name: laporanDpd.organisasi,
          jumlah: sql<number>`count(*)::int`,
        })
        .from(laporanDpd)
        .where(yearCond)
        .groupBy(laporanDpd.schoolCode, laporanDpd.organisasi)
        .orderBy(sql`count(*) desc`),
    ]);

    const byKod = new Map<string, { program: number; kpiValue: number }>();
    let totalPrograms = 0;
    for (const r of terasRows) {
      totalPrograms += r.jumlah;
      const kod = terasKodFromRow(r.terasKod, r.teras);
      if (!kod) continue;
      const prev = byKod.get(kod) ?? { program: 0, kpiValue: 0 };
      let kpiAdd = 0;
      if (kod === "TERAS 1") kpiAdd = r.murid;
      else if (kod === "TERAS 2") kpiAdd = r.guru;
      else if (kod === "TERAS 3") kpiAdd = r.pentadbir;
      else if (kod === "TERAS 4" || kod === "TERAS 5") kpiAdd = r.jumlah;
      else if (kod === "TERAS 6") kpiAdd = r.swasta;
      byKod.set(kod, { program: prev.program + r.jumlah, kpiValue: prev.kpiValue + kpiAdd });
    }

    const monthCounts = Array<number>(12).fill(0);
    for (const m of monthRows) {
      if (m.bulan >= 1 && m.bulan <= 12) monthCounts[m.bulan - 1] = m.jumlah;
    }

    const sekolah: ArchiveSchoolRow[] = schoolRows.map((s) => {
      const code = s.code || s.name.split(/\s+/)[0] || "";
      const cleanName = s.code && s.name.startsWith(`${s.code} `)
        ? s.name.slice(s.code.length + 1).trim()
        : s.name;
      return { code, name: cleanName, jumlah: s.jumlah };
    });

    const teras = buildTerasCards(totalPrograms, byKod);
    const prevArchive = DPD_ARKIB[year - 1];

    return {
      tahun: year,
      sumber: "langsung",
      dikemaskiniPada: null,
      jumlahProgram: totalPrograms,
      jumlahSekolahAktif: new Set(sekolah.map((s) => s.code || s.name)).size,
      jumlahSekolahDaerah: DPD_TOTAL_SEKOLAH,
      jumlahPenglibatan: sumPenglibatan(teras),
      bulanTertinggi: buildPeakMonth(monthCounts),
      teras,
      bulanan: BULAN_PENDEK.map((bulan, i) => ({ bulan, jumlah: monthCounts[i] ?? 0 })),
      bandingTahun: prevArchive ? prevArchive.tahun : null,
      bandingBulanan: prevArchive ? [...prevArchive.bulanan] : null,
      bandingJumlahProgram: prevArchive ? prevArchive.jumlahProgram : null,
      sekolah,
    };
  },
  ["laporan-dpd:analisis"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.laporanDpd] },
);

/** Analisis penuh Laporan DPD untuk tahun diberi (arkib statik atau DB dicache). */
export async function getDpdAnalisis(year: number): Promise<DpdAnalisisData> {
  const archive = DPD_ARKIB[year];
  if (archive) {
    const byKod = new Map(
      archive.teras.map((t) => [t.kod, { program: t.program, kpiValue: t.kpiValue }]),
    );
    const teras = buildTerasCards(archive.jumlahProgram, byKod);
    const prevArchive = DPD_ARKIB[year - 1];
    return {
      tahun: archive.tahun,
      sumber: "arkib",
      dikemaskiniPada: archive.dikemaskiniPada,
      jumlahProgram: archive.jumlahProgram,
      jumlahSekolahAktif: archive.jumlahSekolahAktif,
      jumlahSekolahDaerah: archive.jumlahSekolahDaerah,
      jumlahPenglibatan: sumPenglibatan(teras),
      bulanTertinggi: buildPeakMonth(archive.bulanan),
      teras,
      bulanan: BULAN_PENDEK.map((bulan, i) => ({ bulan, jumlah: archive.bulanan[i] ?? 0 })),
      bandingTahun: prevArchive ? prevArchive.tahun : null,
      bandingBulanan: prevArchive ? [...prevArchive.bulanan] : null,
      bandingJumlahProgram: prevArchive ? prevArchive.jumlahProgram : null,
      sekolah: [...archive.sekolah],
    };
  }
  return getDpdLiveAnalisisCached(year);
}

/** Ringkasan DPD (selaras arkib 2025/2026 & langsung 2027+). */
export async function getDpdSummary(year?: number): Promise<DpdSummary> {
  const targetYear = year ?? Math.max(...(await getDpdAvailableYears()));
  const a = await getDpdAnalisis(targetYear);
  const byKod = new Map(a.teras.map((t) => [t.kod, t.kpiValue]));
  return {
    jumlahProgram: a.jumlahProgram,
    bilMurid: byKod.get("TERAS 1") ?? 0,
    bilPendidik: byKod.get("TERAS 2") ?? 0,
    bilPemimpin: byKod.get("TERAS 3") ?? 0,
    bilSwasta: byKod.get("TERAS 6") ?? 0,
    jumlahSekolahAktif: a.jumlahSekolahAktif,
  };
}

/** Petak KPI untuk paparan ringkas (susunan tetap, label BM). */
export async function getDpdKpiTiles(year?: number): Promise<StatKpi[]> {
  const s = await getDpdSummary(year);
  return [
    { label: "Jumlah Program", value: s.jumlahProgram },
    { label: "Bil. Murid", value: s.bilMurid },
    { label: "Bil. Pendidik", value: s.bilPendidik },
    { label: "Bil. Pemimpin", value: s.bilPemimpin },
    { label: "Bil. Warga Swasta", value: s.bilSwasta },
  ];
}

export async function getDpdMonthly(year: number): Promise<MonthPoint[]> {
  return (await getDpdAnalisis(year)).bulanan;
}

export async function getDpdByTeras(year?: number): Promise<BreakdownPoint[]> {
  const targetYear = year ?? Math.max(...(await getDpdAvailableYears()));
  const a = await getDpdAnalisis(targetYear);
  return a.teras.map((t) => ({ label: t.shortLabel, jumlah: t.program }));
}

export type DpdListItem = {
  id: number;
  tarikh: string;
  organisasi: string;
  namaProgram: string;
  jenisProgram: string;
  terasKod: string;
};

/** Senarai awam laporan DPD — dicache, tanpa emailPelapor. */
export const listDpdPublic = unstable_cache(
  async (page: number, perPage = 20, year?: number) => {
    const safePage = Math.max(1, page);
    const offset = (safePage - 1) * perPage;
    const cond = year != null ? sql`extract(year from ${laporanDpd.tarikh}) = ${year}` : sql`true`;
    const [items, [{ total }]] = await Promise.all([
      db
        .select({
          id: laporanDpd.id,
          tarikh: laporanDpd.tarikh,
          organisasi: laporanDpd.organisasi,
          namaProgram: laporanDpd.namaProgram,
          jenisProgram: laporanDpd.jenisProgram,
          terasKod: laporanDpd.terasKod,
        })
        .from(laporanDpd)
        .where(cond)
        .orderBy(desc(laporanDpd.tarikh), desc(laporanDpd.id))
        .limit(perPage)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(laporanDpd).where(cond),
    ]);
    return { items: items as DpdListItem[], total, perPage };
  },
  ["laporan-dpd:list-public"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.laporanDpd] },
);
