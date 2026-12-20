import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { listPublicDirectory } from "@/lib/direktori/queries";
import { laporanDpd, laporanPhotos, laporanPss } from "@/lib/schema";
import type { LaporanModul } from "./photos";

export type LaporanPhoto = {
  id: number;
  storagePath: string;
  publicUrl: string;
  sortOrder: number;
};

export type SchoolReporterMap = Record<string, { gpict: string; gpm: string }>;

/**
 * Peta nama GPICT & GPM setiap sekolah daripada cache Direktori Sekolah.
 * Tidak menambah query DB tambahan apabila direktori sudah dicache.
 */
export async function getSchoolReporterMap(): Promise<SchoolReporterMap> {
  const [gpictRows, gpmRows] = await Promise.all([
    listPublicDirectory("GPICT"),
    listPublicDirectory("GPM"),
  ]);
  const map: SchoolReporterMap = {};
  for (const r of gpictRows) {
    const name = r.teacherName.trim();
    if (!name) continue;
    map[r.schoolCode] = { gpict: name, gpm: map[r.schoolCode]?.gpm ?? "" };
  }
  for (const r of gpmRows) {
    const name = r.teacherName.trim();
    if (!name) continue;
    map[r.schoolCode] = { gpict: map[r.schoolCode]?.gpict ?? "", gpm: name };
  }
  return map;
}

export async function getSchoolReporterName(
  schoolCode: string,
  role: "GPICT" | "GPM",
): Promise<string> {
  const rows = await listPublicDirectory(role);
  const hit = rows.find((r) => r.schoolCode === schoolCode);
  return hit?.teacherName.trim() ?? "";
}

export async function getLaporanPhotos(
  modul: LaporanModul,
  laporanId: number,
): Promise<LaporanPhoto[]> {
  return db
    .select({
      id: laporanPhotos.id,
      storagePath: laporanPhotos.storagePath,
      publicUrl: laporanPhotos.publicUrl,
      sortOrder: laporanPhotos.sortOrder,
    })
    .from(laporanPhotos)
    .where(and(eq(laporanPhotos.modul, modul), eq(laporanPhotos.laporanId, laporanId)))
    .orderBy(laporanPhotos.sortOrder);
}

/** Versi awam Laporan DPD — emailPelapor TIDAK dipulangkan. */
export async function getLaporanDpd(id: number) {
  const [row] = await db
    .select({
      id: laporanDpd.id,
      tarikh: laporanDpd.tarikh,
      schoolCode: laporanDpd.schoolCode,
      zon: laporanDpd.zon,
      organisasi: laporanDpd.organisasi,
      namaProgram: laporanDpd.namaProgram,
      lokasiKategori: laporanDpd.lokasiKategori,
      lokasi: laporanDpd.lokasi,
      jenisProgram: laporanDpd.jenisProgram,
      bilMurid: laporanDpd.bilMurid,
      bilGuru: laporanDpd.bilGuru,
      bilPentadbir: laporanDpd.bilPentadbir,
      bilSwasta: laporanDpd.bilSwasta,
      terasKod: laporanDpd.terasKod,
      strategiKod: laporanDpd.strategiKod,
      inisiatifKod: laporanDpd.inisiatifKod,
      teras: laporanDpd.teras,
      strategi: laporanDpd.strategi,
      inisiatif: laporanDpd.inisiatif,
      namaPelapor: laporanDpd.namaPelapor,
      jawatanPelapor: laporanDpd.jawatanPelapor,
      status: laporanDpd.status,
      createdAt: laporanDpd.createdAt,
      updatedAt: laporanDpd.updatedAt,
    })
    .from(laporanDpd)
    .where(eq(laporanDpd.id, id))
    .limit(1);
  if (!row) return null;
  const photos = await getLaporanPhotos("dpd", id);
  return { ...row, photos };
}

export async function getLaporanPss(id: number) {
  const [row] = await db
    .select({
      id: laporanPss.id,
      schoolCode: laporanPss.schoolCode,
      schoolName: laporanPss.schoolName,
      zon: laporanPss.zon,
      dimensi: laporanPss.dimensi,
      namaProgram: laporanPss.namaProgram,
      tarikhMula: laporanPss.tarikhMula,
      tarikhTamat: laporanPss.tarikhTamat,
      tempoh: laporanPss.tempoh,
      pelapor: laporanPss.pelapor,
      jawatan: laporanPss.jawatan,
      bilGuru: laporanPss.bilGuru,
      bilMurid: laporanPss.bilMurid,
      objektif: laporanPss.objektif,
      ringkasan: laporanPss.ringkasan,
      impak: laporanPss.impak,
      status: laporanPss.status,
      createdAt: laporanPss.createdAt,
      updatedAt: laporanPss.updatedAt,
    })
    .from(laporanPss)
    .where(eq(laporanPss.id, id))
    .limit(1);
  if (!row) return null;
  const photos = await getLaporanPhotos("pss", id);
  return { ...row, photos };
}

export async function listLaporanDpd(year?: number) {
  const cond = year != null ? sql`extract(year from ${laporanDpd.tarikh}) = ${year}` : sql`true`;
  return db
    .select()
    .from(laporanDpd)
    .where(cond)
    .orderBy(desc(laporanDpd.tarikh), desc(laporanDpd.id));
}

export async function listLaporanPss(year?: number) {
  const cond =
    year != null ? sql`extract(year from ${laporanPss.tarikhMula}) = ${year}` : sql`true`;
  return db
    .select()
    .from(laporanPss)
    .where(cond)
    .orderBy(desc(laporanPss.tarikhMula), desc(laporanPss.id));
}

/** Statistik PSS: bilangan laporan sebulan (untuk carta admin). */
export async function pssMonthlyCounts(): Promise<{ bulan: string; jumlah: number }[]> {
  const rows = await db
    .select({
      bulan: sql<string>`to_char(${laporanPss.tarikhMula}, 'YYYY-MM')`,
      jumlah: sql<number>`count(*)::int`,
    })
    .from(laporanPss)
    .groupBy(sql`to_char(${laporanPss.tarikhMula}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${laporanPss.tarikhMula}, 'YYYY-MM')`);
  return rows;
}
