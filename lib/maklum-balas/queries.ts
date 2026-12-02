import "server-only";

import { unstable_cache } from "next/cache";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { CACHE_TAGS, LONG_REVALIDATE_S } from "@/lib/cache-tags";
import {
  contactRoles,
  mbBorang,
  mbItem,
  mbJawapan,
  mbJawapanItem,
  schools,
} from "@/lib/schema";
import { isModBukti, type ModBukti } from "./enums";
import { hashTokenUrus } from "./token";
import { isKodAwam, isTokenUrus } from "./url";

export type BorangRow = typeof mbBorang.$inferSelect;
export type ItemRow = typeof mbItem.$inferSelect;
export type JawapanRow = typeof mbJawapan.$inferSelect;
export type JawapanItemRow = typeof mbJawapanItem.$inferSelect;
export type JawapanLengkap = JawapanRow & { items: JawapanItemRow[] };

/** Tag cache satu borang (definisi + senarai sekolah sudah hantar). */
export function tagBorangMb(kodAwam: string): string {
  return `mb:${kodAwam}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ================================ Borang ================================ */

/** Borang milik pautan urus (null jika token tidak sah / dijana semula). */
export async function getBorangByToken(token: string): Promise<BorangRow | null> {
  if (!isTokenUrus(token)) return null;
  const [row] = await db
    .select()
    .from(mbBorang)
    .where(eq(mbBorang.tokenUrusHash, hashTokenUrus(token)))
    .limit(1);
  return row ?? null;
}

export async function getBorangById(id: string): Promise<BorangRow | null> {
  if (!UUID.test(id)) return null;
  const [row] = await db.select().from(mbBorang).where(eq(mbBorang.id, id)).limit(1);
  return row ?? null;
}

export async function getBorangByKodAwam(kod: string): Promise<BorangRow | null> {
  if (!isKodAwam(kod)) return null;
  const [row] = await db.select().from(mbBorang).where(eq(mbBorang.kodAwam, kod)).limit(1);
  return row ?? null;
}

/** Medan borang yang dipaparkan kepada sekolah (boleh disiri — selamat untuk cache). */
export type BorangAwam = {
  id: string;
  kodAwam: string;
  sektor: string;
  pegawai: string;
  tajuk: string;
  penerangan: string;
  pautanRujukan: string;
  dibuka: boolean;
  digantung: boolean;
  tarikhTutup: string | null;
  tarikhTutupMaks: string;
  catatanMin: number;
  gaya5w1h: boolean;
  modBukti: ModBukti;
  bolehGambar: boolean;
  /** Tahun dicipta (folder Drive gambar bukti). */
  tahun: number;
  /** Pernah dibuka kepada sekolah (beza "belum dibuka" vs "ditutup"). */
  pernahDibuka: boolean;
};

export type ItemAwam = {
  id: string;
  bil: string;
  perkara: string;
  tindakan: string;
  panduan: string;
  sasaran: string;
  sekolahKhusus: string[];
};

export function keBorangAwam(b: BorangRow): BorangAwam {
  return {
    id: b.id,
    kodAwam: b.kodAwam,
    sektor: b.sektor,
    pegawai: b.pegawai,
    tajuk: b.tajuk,
    penerangan: b.penerangan,
    pautanRujukan: b.pautanRujukan,
    dibuka: b.dibuka,
    digantung: b.digantung,
    tarikhTutup: b.tarikhTutup,
    tarikhTutupMaks: b.tarikhTutupMaks,
    catatanMin: b.catatanMin,
    gaya5w1h: b.gaya5w1h,
    modBukti: isModBukti(b.modBukti) ? b.modBukti : "PILIHAN",
    bolehGambar: b.bolehGambar,
    tahun: b.createdAt.getFullYear(),
    pernahDibuka: Boolean(b.pertamaDibuka),
  };
}

async function muatBorangAwam(
  kod: string,
): Promise<{ borang: BorangAwam; items: ItemAwam[]; sudahHantar: string[] } | null> {
  const b = await getBorangByKodAwam(kod);
  if (!b) return null;
  const items = await db
    .select({
      id: mbItem.id,
      bil: mbItem.bil,
      perkara: mbItem.perkara,
      tindakan: mbItem.tindakan,
      panduan: mbItem.panduan,
      sasaran: mbItem.sasaran,
      sekolahKhusus: mbItem.sekolahKhusus,
    })
    .from(mbItem)
    .where(and(eq(mbItem.borangId, b.id), eq(mbItem.aktif, true)))
    .orderBy(asc(mbItem.sort));
  const hantar = await db
    .select({ schoolCode: mbJawapan.schoolCode })
    .from(mbJawapan)
    .where(eq(mbJawapan.borangId, b.id));
  return { borang: keBorangAwam(b), items, sudahHantar: hantar.map((h) => h.schoolCode) };
}

/**
 * Borang awam (definisi + perkara aktif + kod sekolah sudah hantar), dicache 24 jam dan
 * dibatalkan oleh setiap tulisan (tag per borang) — kos DB tidak naik ikut bilangan pelawat.
 */
export function getBorangAwamCached(kod: string) {
  const k = kod.trim().toUpperCase();
  if (!isKodAwam(k)) return Promise.resolve(null);
  return unstable_cache(() => muatBorangAwam(k), ["mb:borang-awam", k], {
    revalidate: LONG_REVALIDATE_S,
    tags: [CACHE_TAGS.maklumBalas, tagBorangMb(k)],
  })();
}

/* ================================ Perkara ================================ */

export async function listItem(borangId: string): Promise<ItemRow[]> {
  return db.select().from(mbItem).where(eq(mbItem.borangId, borangId)).orderBy(asc(mbItem.sort));
}

/** Bilangan jawapan sekolah setiap perkara (perkara berjawapan tidak boleh dipadam). */
export async function bilanganJawapanMengikutItem(borangId: string): Promise<Map<string, number>> {
  const rows = await db
    .select({ itemId: mbJawapanItem.itemId, n: count() })
    .from(mbJawapanItem)
    .innerJoin(mbItem, eq(mbItem.id, mbJawapanItem.itemId))
    .where(eq(mbItem.borangId, borangId))
    .groupBy(mbJawapanItem.itemId);
  return new Map(rows.map((r) => [r.itemId, Number(r.n)]));
}

/* ================================ Jawapan ================================ */

export async function getJawapanBySchool(
  borangId: string,
  schoolCode: string,
): Promise<JawapanLengkap | null> {
  const [row] = await db
    .select()
    .from(mbJawapan)
    .where(and(eq(mbJawapan.borangId, borangId), eq(mbJawapan.schoolCode, schoolCode)))
    .limit(1);
  if (!row) return null;
  const items = await db.select().from(mbJawapanItem).where(eq(mbJawapanItem.jawapanId, row.id));
  return { ...row, items };
}

export async function getJawapanByReceipt(
  borangId: string,
  schoolCode: string,
  receipt: string,
): Promise<JawapanLengkap | null> {
  const rec = await getJawapanBySchool(borangId, schoolCode);
  if (!rec || rec.receiptToken.toUpperCase() !== receipt.trim().toUpperCase()) return null;
  return rec;
}

export async function adaJawapan(borangId: string, schoolCode: string): Promise<boolean> {
  const [row] = await db
    .select({ id: mbJawapan.id })
    .from(mbJawapan)
    .where(and(eq(mbJawapan.borangId, borangId), eq(mbJawapan.schoolCode, schoolCode)))
    .limit(1);
  return Boolean(row);
}

/**
 * Semua jawapan satu borang. `denganTeks: false` = status sahaja (kemajuan/matriks) —
 * catatan & bukti tidak ditarik (jimat egress).
 */
export async function listJawapanBorang(
  borangId: string,
  opts: { denganTeks?: boolean } = {},
): Promise<{ jawapan: JawapanRow[]; items: JawapanItemRow[] }> {
  const jawapan = await db.select().from(mbJawapan).where(eq(mbJawapan.borangId, borangId));
  if (jawapan.length === 0) return { jawapan, items: [] };
  const ids = jawapan.map((j) => j.id);
  if (opts.denganTeks === false) {
    const ringkas = await db
      .select({ id: mbJawapanItem.id, jawapanId: mbJawapanItem.jawapanId, itemId: mbJawapanItem.itemId, status: mbJawapanItem.status })
      .from(mbJawapanItem)
      .where(inArray(mbJawapanItem.jawapanId, ids));
    return {
      jawapan,
      items: ringkas.map((r) => ({ ...r, catatan: "", pautanBukti: "", fotoBukti: [] })),
    };
  }
  const items = await db.select().from(mbJawapanItem).where(inArray(mbJawapanItem.jawapanId, ids));
  return { jawapan, items };
}

/* ================================ Sekolah ================================ */

export async function getSchoolByCode(
  code: string,
): Promise<{ code: string; name: string; zone: string } | null> {
  const [row] = await db
    .select({ code: schools.code, name: schools.name, zone: schools.zone })
    .from(schools)
    .where(eq(schools.code, code))
    .limit(1);
  return row ?? null;
}

/** Nama PGB daripada direktori (versi semasa) — nama SAHAJA, tiada nombor telefon. */
export async function getNamaPgb(schoolCode: string): Promise<string> {
  const [row] = await db
    .select({ nama: contactRoles.teacherName })
    .from(schools)
    .innerJoin(
      contactRoles,
      and(eq(contactRoles.versionId, schools.currentVersionId), eq(contactRoles.role, "PGB")),
    )
    .where(eq(schools.code, schoolCode))
    .limit(1);
  return row?.nama?.trim() ?? "";
}

/* ================================ Admin USTP ================================ */

export type BorangAdminBaris = BorangRow & { bilItem: number; bilJawapan: number };

/** Semua borang (terkini dahulu) + kiraan perkara & jawapan — tanpa token. */
export async function listBorangAdmin(): Promise<BorangAdminBaris[]> {
  const borang = await db.select().from(mbBorang).orderBy(desc(mbBorang.createdAt));
  if (borang.length === 0) return [];
  const ids = borang.map((b) => b.id);
  const item = await db
    .select({ borangId: mbItem.borangId, n: count() })
    .from(mbItem)
    .where(inArray(mbItem.borangId, ids))
    .groupBy(mbItem.borangId);
  const jawapan = await db
    .select({ borangId: mbJawapan.borangId, n: count() })
    .from(mbJawapan)
    .where(inArray(mbJawapan.borangId, ids))
    .groupBy(mbJawapan.borangId);
  const bilItem = new Map(item.map((r) => [r.borangId, Number(r.n)]));
  const bilJawapan = new Map(jawapan.map((r) => [r.borangId, Number(r.n)]));
  return borang.map((b) => ({
    ...b,
    bilItem: bilItem.get(b.id) ?? 0,
    bilJawapan: bilJawapan.get(b.id) ?? 0,
  }));
}

/** Nama sektor yang pernah digunakan (cadangan borang baharu). */
export async function listSektorPernah(): Promise<string[]> {
  const rows = await db.selectDistinct({ sektor: mbBorang.sektor }).from(mbBorang);
  return rows.map((r) => r.sektor).filter(Boolean).sort((a, b) => a.localeCompare(b, "ms"));
}
