import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { normalizeMalaysianMobile } from "@/lib/direktori/config";
import { contactRoles, kunjungBantuDraf, kunjungBantuPss, kunjungBantuPssSesi, schools } from "@/lib/schema";
import {
  PUSINGAN,
  bersihJawapanPss,
  isStatusRekod,
  sesiDrafPss,
  sesiLalai,
  susunSesiTerkini,
  type JawapanPss,
  type Pusingan,
  type SesiPss,
  type Semakan,
  type StatusRekod,
} from "./instrumen";

export { getSekolah } from "@/lib/kunjung-bantu/queries";

/**
 * GPM semasa daripada Direktori. `telefon` (60…) untuk kegunaan pelayan sahaja — jangan hantar ke
 * borang awam; hantar `Boolean(telefon)`.
 */
export async function getGpmPss(schoolCode: string): Promise<{ nama: string; telefon: string }> {
  const [row] = await db
    .select({
      nama: contactRoles.teacherName,
      phone: contactRoles.phone,
      phoneNormalized: contactRoles.phoneNormalized,
    })
    .from(schools)
    .innerJoin(
      contactRoles,
      and(eq(contactRoles.versionId, schools.currentVersionId), eq(contactRoles.role, "GPM")),
    )
    .where(eq(schools.code, schoolCode))
    .limit(1);
  return {
    nama: row?.nama.trim() ?? "",
    telefon: row ? row.phoneNormalized || normalizeMalaysianMobile(row.phone) : "",
  };
}

export type RekodKunjungBantuPss = {
  id: string;
  sesi: string;
  schoolCode: string;
  namaPelapor: string;
  jawapan: JawapanPss;
  gambarPath: string;
  gambarUrl: string;
  receiptToken: string;
  status: StatusRekod;
  tarikhHantar: Date;
  semakan: Semakan;
  isu: string;
  ulasanPegawai: string;
  namaPegawai: string;
  jawatanPegawai: string;
  tarikhPenilaian: string | null;
  disemakPada: Date | null;
  disahkanPada: Date | null;
};

function keRekod(r: typeof kunjungBantuPss.$inferSelect): RekodKunjungBantuPss {
  return {
    id: r.id,
    sesi: r.sesi,
    schoolCode: r.schoolCode,
    namaPelapor: r.namaPelapor,
    jawapan: bersihJawapanPss(r.jawapan),
    gambarPath: r.gambarPath,
    gambarUrl: r.gambarUrl,
    receiptToken: r.receiptToken,
    status: isStatusRekod(r.status) ? r.status : "DIHANTAR",
    tarikhHantar: r.tarikhHantar,
    semakan: (r.semakan ?? {}) as Semakan,
    isu: r.isu,
    ulasanPegawai: r.ulasanPegawai,
    namaPegawai: r.namaPegawai,
    jawatanPegawai: r.jawatanPegawai,
    tarikhPenilaian: r.tarikhPenilaian,
    disemakPada: r.disemakPada,
    disahkanPada: r.disahkanPada,
  };
}

export async function getRekodPss(
  schoolCode: string,
  sesi: string,
): Promise<RekodKunjungBantuPss | null> {
  const [row] = await db
    .select()
    .from(kunjungBantuPss)
    .where(and(eq(kunjungBantuPss.sesi, sesi), eq(kunjungBantuPss.schoolCode, schoolCode)))
    .limit(1);
  return row ? keRekod(row) : null;
}

/** Rekod sekolah jika nombor tiket sepadan (tidak sensitif huruf). */
export async function getRekodPssByResit(
  schoolCode: string,
  sesi: string,
  resit: string,
): Promise<RekodKunjungBantuPss | null> {
  const rekod = await getRekodPss(schoolCode, sesi);
  if (!rekod || !resit || rekod.receiptToken.toUpperCase() !== resit.toUpperCase()) return null;
  return rekod;
}

/** Admin: ringkasan semua rekod satu sesi. */
export async function listRekodPssAdmin(sesi: string) {
  const rows = await db
    .select({
      schoolCode: kunjungBantuPss.schoolCode,
      status: kunjungBantuPss.status,
      tarikhHantar: kunjungBantuPss.tarikhHantar,
      jawapan: kunjungBantuPss.jawapan,
      tarikhPenilaian: kunjungBantuPss.tarikhPenilaian,
    })
    .from(kunjungBantuPss)
    .where(eq(kunjungBantuPss.sesi, sesi));
  return rows.map((r) => ({
    ...r,
    status: isStatusRekod(r.status) ? r.status : ("DIHANTAR" as StatusRekod),
    jawapan: bersihJawapanPss(r.jawapan),
  }));
}

export async function listKodSudahHantarPss(sesi: string): Promise<string[]> {
  const rows = await db
    .select({ kod: kunjungBantuPss.schoolCode })
    .from(kunjungBantuPss)
    .where(eq(kunjungBantuPss.sesi, sesi));
  return rows.map((r) => r.kod);
}

/** Draf pelayan sekolah bagi satu sesi (null jika tiada). */
export async function getDrafPss(
  schoolCode: string,
  sesi: string,
): Promise<{ jawapan: JawapanPss; disimpan: string } | null> {
  const [row] = await db
    .select()
    .from(kunjungBantuDraf)
    .where(and(eq(kunjungBantuDraf.sesi, sesiDrafPss(sesi)), eq(kunjungBantuDraf.schoolCode, schoolCode)))
    .limit(1);
  if (!row) return null;
  return { jawapan: bersihJawapanPss(row.data), disimpan: row.updatedAt.toISOString() };
}

/** Kod sekolah yang ada draf pelayan bagi satu sesi (untuk status "Draf" admin). */
export async function listKodDrafPss(sesi: string): Promise<string[]> {
  const rows = await db
    .select({ kod: kunjungBantuDraf.schoolCode })
    .from(kunjungBantuDraf)
    .where(eq(kunjungBantuDraf.sesi, sesiDrafPss(sesi)));
  return rows.map((r) => r.kod);
}

/* ============================== Tetapan Sesi ============================== */

function keSesi(r: typeof kunjungBantuPssSesi.$inferSelect): SesiPss {
  return {
    kod: r.kod,
    tahun: r.tahun,
    pusingan: (PUSINGAN as readonly string[]).includes(r.pusingan) ? (r.pusingan as Pusingan) : "AWAL",
    status: r.status === "DIBUKA" ? "DIBUKA" : "DITUTUP",
    tarikhMula: r.tarikhMula,
    tarikhAkhir: r.tarikhAkhir,
  };
}

/** Semua sesi yang didaftarkan admin, terkini dahulu. */
export async function listSesiPss(): Promise<SesiPss[]> {
  const rows = await db.select().from(kunjungBantuPssSesi);
  return rows.map(keSesi).sort((a, b) => susunSesiTerkini(a.kod, b.kod));
}

export async function getSesiPss(kod: string): Promise<SesiPss | null> {
  const [row] = await db.select().from(kunjungBantuPssSesi).where(eq(kunjungBantuPssSesi.kod, kod)).limit(1);
  return row ? keSesi(row) : null;
}

/** Sesi yang sedang dibuka untuk GPM (paling banyak satu), atau null. */
export async function getSesiDibukaPss(): Promise<SesiPss | null> {
  const [row] = await db
    .select()
    .from(kunjungBantuPssSesi)
    .where(eq(kunjungBantuPssSesi.status, "DIBUKA"))
    .limit(1);
  return row ? keSesi(row) : null;
}

/**
 * Pilihan sesi untuk penapis laporan + sesi lalai: sesi dibuka, jika tiada sesi terkini yang
 * didaftarkan, jika tiada langsung ikut kalendar.
 */
export async function pilihanSesiPss(): Promise<{ senarai: SesiPss[]; lalai: string }> {
  const senarai = await listSesiPss();
  const lalai = senarai.find((s) => s.status === "DIBUKA")?.kod ?? senarai[0]?.kod ?? sesiLalai();
  return { senarai, lalai };
}

/** Bilangan rekod + draf bagi satu sesi (sesi yang ada data tidak boleh dipadam). */
export async function kiraDataSesiPss(kod: string): Promise<number> {
  const rekod = await listKodSudahHantarPss(kod);
  const draf = await listKodDrafPss(kod);
  return rekod.length + draf.length;
}
