import "server-only";

import { and, desc, eq, isNull, lt, ne, sql } from "drizzle-orm";
import { revalidateTag, unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { db, withDbTimeout } from "@/lib/db";
import { stafSesi, users } from "@/lib/schema";

/**
 * Rekod sesi staf (`staf_sesi`): log masuk, semakan setiap permintaan, dan log keluar dari jauh.
 * Semua tulisan ke jadual ini MESTI melalui fail ini supaya cache semakan turut dibatalkan —
 * mengubah baris terus dalam Supabase mengambil masa sehingga peranti itu disemak semula.
 */

export type CaraLogMasuk = "KATA_LALUAN" | "TELEGRAM";
export type SebabTamat = "LOG_KELUAR" | "DITAMATKAN" | "TUKAR_KATA_LALUAN";

/** Selang semakan DB bagi satu peranti; antara semakan, jawapan datang daripada cache. */
const SEMAK_SETIAP_S = 10 * 60;
const SIMPAN_HARI = 90;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const tagSesi = (id: string) => `staf-sesi:${id}`;

async function maklumatPeranti(): Promise<{ userAgent: string; ip: string }> {
  const h = await headers();
  return {
    userAgent: (h.get("user-agent") ?? "").slice(0, 400),
    ip: (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().slice(0, 64),
  };
}

/** Rekodkan log masuk baharu; pulangkan id untuk dibawa dalam token. */
export async function ciptaSesi(userId: number, cara: CaraLogMasuk): Promise<string> {
  const peranti = await maklumatPeranti();
  const [baris] = await withDbTimeout(
    db.insert(stafSesi).values({ userId, cara, ...peranti }).returning({ id: stafSesi.id }),
  );
  // Buang rekod lama di sini supaya tiada cron tambahan; gagal = dibuang pada log masuk berikutnya.
  await withDbTimeout(
    db.delete(stafSesi).where(lt(stafSesi.aktifTerakhir, sql`now() - make_interval(days => ${SIMPAN_HARI})`)),
  ).catch((e) => console.error("[sesi] pembersihan gagal", e));
  return baris!.id;
}

/** Satu query: catat aktiviti terakhir DAN sahkan sesi belum ditamatkan serta akaun masih aktif. */
async function sentuhSesi(id: string): Promise<boolean> {
  const rows = await withDbTimeout(
    db.execute(sql`
      update staf_sesi s set aktif_terakhir = now()
      from users u
      where s.id = ${id}::uuid and u.id = s.user_id and s.tamat_pada is null and u.aktif
      returning s.id
    `),
    4000,
  );
  return rows.length > 0;
}

/**
 * Sesi ini masih dibenarkan? Dicache 10 minit bagi setiap peranti (had egress Supabase) dan
 * dibatalkan serta-merta oleh `tamatkanSesi`.
 *
 * DB tidak menjawab → dibenarkan: gangguan singkat tidak patut melog keluar semua staf, dan
 * halaman admin tidak boleh membaca/menulis data tanpa DB pun.
 */
export async function sesiMasihAktif(id: unknown): Promise<boolean> {
  if (typeof id !== "string" || !UUID.test(id)) return false;
  try {
    return await unstable_cache(() => sentuhSesi(id), ["staf-sesi", id], {
      revalidate: SEMAK_SETIAP_S,
      tags: [tagSesi(id)],
    })();
  } catch (e) {
    console.error("[sesi] semakan gagal — sesi dibenarkan sementara", e);
    return true;
  }
}

/**
 * Tamatkan satu sesi (`id`, pilihan: milik `userId` sahaja) atau semua sesi seorang staf
 * (`userId`, pilihan: kecuali peranti semasa). Pulangkan bilangan yang ditamatkan.
 */
export async function tamatkanSesi(
  sasaran: { id: string; userId?: number } | { userId: number; kecuali?: string },
  sebab: SebabTamat,
): Promise<number> {
  const syarat = [isNull(stafSesi.tamatPada)];
  if ("id" in sasaran) {
    if (!UUID.test(sasaran.id)) return 0;
    syarat.push(eq(stafSesi.id, sasaran.id));
  } else if (sasaran.kecuali) {
    if (!UUID.test(sasaran.kecuali)) throw new Error("Id sesi semasa tidak sah.");
    syarat.push(ne(stafSesi.id, sasaran.kecuali));
  }
  if (sasaran.userId !== undefined) syarat.push(eq(stafSesi.userId, sasaran.userId));

  const rows = await withDbTimeout(
    db
      .update(stafSesi)
      .set({ tamatPada: new Date(), sebabTamat: sebab })
      .where(and(...syarat))
      .returning({ id: stafSesi.id }),
  );
  for (const r of rows) revalidateTag(tagSesi(r.id));
  return rows.length;
}

/** Senarai sesi (aktif dahulu). Tanpa `userId` = semua staf (Admin). */
export async function senaraiSesi(userId?: number) {
  return withDbTimeout(
    db
      .select({
        id: stafSesi.id,
        userId: stafSesi.userId,
        nama: users.nama,
        cara: stafSesi.cara,
        userAgent: stafSesi.userAgent,
        ip: stafSesi.ip,
        logMasukPada: stafSesi.logMasukPada,
        aktifTerakhir: stafSesi.aktifTerakhir,
        tamatPada: stafSesi.tamatPada,
        sebabTamat: stafSesi.sebabTamat,
      })
      .from(stafSesi)
      .innerJoin(users, eq(users.id, stafSesi.userId))
      .where(userId === undefined ? undefined : eq(stafSesi.userId, userId))
      .orderBy(desc(isNull(stafSesi.tamatPada)), desc(stafSesi.aktifTerakhir))
      .limit(userId === undefined ? 300 : 50),
  );
}

export type BarisSesi = Awaited<ReturnType<typeof senaraiSesi>>[number];
