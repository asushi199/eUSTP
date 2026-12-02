"use server";

/**
 * Tindakan sektor melalui PAUTAN URUS (tiada log masuk). Setiap tindakan mengesahkan token
 * (hash SHA-256 → `mb_borang`) dan menolak perubahan bila borang digantung oleh USTP.
 */

import { revalidatePath, revalidateTag } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, withDbTimeout } from "@/lib/db";
import { mbBorang, mbItem, mbJawapan, mbJawapanItem, schools } from "@/lib/schema";
import { formatTarikhMs, hariIniKl, isTarikhIso } from "@/lib/maklum-balas/enums";
import { getBorangByToken, listItem, tagBorangMb, type BorangRow } from "@/lib/maklum-balas/queries";
import {
  isRalatTimeoutDb,
  MESEJ_DB_PERLAHAN,
  MESEJ_DIGANTUNG,
  MESEJ_PAUTAN_URUS_TIDAK_SAH,
} from "@/lib/maklum-balas/ralat";
import type { DataPentas, VersiPentas } from "@/lib/maklum-balas/pembentangan";
import { muatDataPentasMb, tetapkanSorotanMb, versiPentasMb } from "@/lib/maklum-balas/pentas-data";
import { janaTiket } from "@/lib/maklum-balas/token";
import { laluanUrus } from "@/lib/maklum-balas/url";
import { itemInputSchema, tetapanSchema, type ItemInput } from "@/lib/maklum-balas/validation";

export type UrusMbResult = { ok: boolean; error?: string; tiket?: string; bil?: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Sah = { ok: true; borang: BorangRow } | { ok: false; error: string };

async function sahkanUrus(token: string): Promise<Sah> {
  const borang = await getBorangByToken(String(token ?? ""));
  if (!borang) return { ok: false, error: MESEJ_PAUTAN_URUS_TIDAK_SAH };
  if (borang.digantung) return { ok: false, error: MESEJ_DIGANTUNG };
  return { ok: true, borang };
}

/** Selepas setiap perubahan: catat masa urus + batalkan cache borang awam. */
async function selepasUbah(token: string, borang: BorangRow) {
  await db
    .update(mbBorang)
    .set({ urusTerakhir: new Date(), updatedAt: new Date() })
    .where(eq(mbBorang.id, borang.id))
    .catch(() => undefined);
  revalidateTag(tagBorangMb(borang.kodAwam));
  revalidatePath(laluanUrus(token));
  revalidatePath("/admin/maklum-balas");
}

function ralat(e: unknown, lalai: string): UrusMbResult {
  return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : lalai };
}

async function kodSekolahTiada(kod: readonly string[]): Promise<string[]> {
  if (kod.length === 0) return [];
  const ada = await db.select({ code: schools.code }).from(schools).where(inArray(schools.code, [...kod]));
  const set = new Set(ada.map((r) => r.code));
  return kod.filter((k) => !set.has(k));
}

/* ================================ Tetapan ================================ */

export async function urusSimpanTetapanMb(token: string, formData: FormData): Promise<UrusMbResult> {
  const parsed = tetapanSchema.safeParse({
    tajuk: formData.get("tajuk") ?? "",
    penerangan: formData.get("penerangan") ?? "",
    pautanRujukan: formData.get("pautanRujukan") ?? "",
    tarikhTutup: formData.get("tarikhTutup") ?? "",
    catatanMin: formData.get("catatanMin") ?? 0,
    gaya5w1h: formData.get("gaya5w1h") === "yes",
    modBukti: formData.get("modBukti") ?? "PILIHAN",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak sah." };
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const { borang } = sah;
        const { tarikhTutup: tutupRaw, ...data } = parsed.data;
        let tarikhTutup: string | null = null;
        if (tutupRaw) {
          if (!isTarikhIso(tutupRaw)) return { ok: false, error: "Tarikh tutup tidak sah." };
          if (tutupRaw > borang.tarikhTutupMaks) {
            return {
              ok: false,
              error: `Tarikh tutup tidak boleh melebihi had USTP (${formatTarikhMs(borang.tarikhTutupMaks)}).`,
            };
          }
          tarikhTutup = tutupRaw;
        }
        if (borang.dibuka && !tarikhTutup) {
          return { ok: false, error: "Borang sedang dibuka — tarikh tutup wajib. Tutup borang dahulu untuk mengosongkannya." };
        }
        await db
          .update(mbBorang)
          .set({ ...data, tarikhTutup, updatedAt: new Date() })
          .where(eq(mbBorang.id, borang.id));
        await selepasUbah(token, borang);
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal menyimpan tetapan.");
  }
}

/** Buka (terbit kepada sekolah) atau tutup borang. */
export async function urusBukaTutupMb(token: string, buka: boolean): Promise<UrusMbResult> {
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const { borang } = sah;
        if (buka) {
          if (borang.tajuk.trim().length < 3) return { ok: false, error: "Isi tajuk borang dahulu (tab Tetapan)." };
          if (!borang.tarikhTutup) return { ok: false, error: "Tetapkan tarikh tutup dahulu (tab Tetapan)." };
          const hari = hariIniKl();
          if (borang.tarikhTutup < hari) {
            return { ok: false, error: "Tarikh tutup sudah berlalu. Kemas kini tarikh tutup dahulu." };
          }
          if (borang.tarikhTutupMaks < hari) {
            return { ok: false, error: "Had tempoh USTP untuk borang ini sudah tamat. Hubungi USTP untuk lanjutan." };
          }
          const [aktif] = await db
            .select({ n: sql<number>`count(*)` })
            .from(mbItem)
            .where(and(eq(mbItem.borangId, borang.id), eq(mbItem.aktif, true)));
          if (!Number(aktif?.n ?? 0)) return { ok: false, error: "Tambah sekurang-kurangnya satu perkara aktif dahulu." };
        }
        await db
          .update(mbBorang)
          .set({
            dibuka: Boolean(buka),
            pertamaDibuka: buka ? (borang.pertamaDibuka ?? new Date()) : borang.pertamaDibuka,
            updatedAt: new Date(),
          })
          .where(eq(mbBorang.id, borang.id));
        await selepasUbah(token, borang);
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal mengemas kini status borang.");
  }
}

/* ================================ Perkara ================================ */

function bacaItem(formData: FormData) {
  const sekolahKhusus = [
    ...new Set(
      formData
        .getAll("sekolahKhusus")
        .map((v) => String(v).trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
  return itemInputSchema.safeParse({
    bil: formData.get("bil") ?? "",
    perkara: formData.get("perkara") ?? "",
    tindakan: formData.get("tindakan") ?? "",
    panduan: formData.get("panduan") ?? "",
    sasaran: formData.get("sasaran") || "SEMUA",
    sekolahKhusus,
  });
}

async function bilItem(borangId: string): Promise<{ jumlah: number; maksSort: number }> {
  const [r] = await db
    .select({ n: sql<number>`count(*)`, maks: sql<number>`coalesce(max(${mbItem.sort}), 0)` })
    .from(mbItem)
    .where(eq(mbItem.borangId, borangId));
  return { jumlah: Number(r?.n ?? 0), maksSort: Number(r?.maks ?? 0) };
}

/** Tambah atau kemas kini satu perkara. */
export async function urusSimpanItemMb(token: string, formData: FormData): Promise<UrusMbResult> {
  const parsed = bacaItem(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak sah." };
  const id = String(formData.get("id") ?? "").trim();
  const aktif = formData.get("aktif") === "yes";
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const { borang } = sah;
        const tiada = await kodSekolahTiada(parsed.data.sekolahKhusus);
        if (tiada.length > 0) return { ok: false, error: `Kod sekolah tidak dijumpai: ${tiada.join(", ")}.` };
        if (id) {
          if (!UUID.test(id)) return { ok: false, error: "Perkara tidak dijumpai." };
          const [row] = await db
            .update(mbItem)
            .set({ ...parsed.data, aktif })
            .where(and(eq(mbItem.id, id), eq(mbItem.borangId, borang.id)))
            .returning({ id: mbItem.id });
          if (!row) return { ok: false, error: "Perkara tidak dijumpai." };
        } else {
          const { jumlah, maksSort } = await bilItem(borang.id);
          if (jumlah >= borang.hadItem) {
            return { ok: false, error: `Had ${borang.hadItem} perkara telah dicapai. Hubungi USTP jika perlu lebih.` };
          }
          await db.insert(mbItem).values({ ...parsed.data, aktif, borangId: borang.id, sort: maksSort + 1 });
        }
        await selepasUbah(token, borang);
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal menyimpan perkara.");
  }
}

export async function urusTogolItemMb(token: string, itemId: string, aktif: boolean): Promise<UrusMbResult> {
  if (!UUID.test(String(itemId ?? ""))) return { ok: false, error: "Perkara tidak dijumpai." };
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const [row] = await db
          .update(mbItem)
          .set({ aktif: Boolean(aktif) })
          .where(and(eq(mbItem.id, itemId), eq(mbItem.borangId, sah.borang.id)))
          .returning({ id: mbItem.id });
        if (!row) return { ok: false, error: "Perkara tidak dijumpai." };
        await selepasUbah(token, sah.borang);
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal mengemas kini perkara.");
  }
}

/** Padam perkara — hanya jika belum ada jawapan sekolah (jika ada, nyahaktifkan sahaja). */
export async function urusPadamItemMb(token: string, itemId: string): Promise<UrusMbResult> {
  if (!UUID.test(String(itemId ?? ""))) return { ok: false, error: "Perkara tidak dijumpai." };
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const [jawapan] = await db
          .select({ id: mbJawapanItem.id })
          .from(mbJawapanItem)
          .where(eq(mbJawapanItem.itemId, itemId))
          .limit(1);
        if (jawapan) {
          return { ok: false, error: "Perkara ini sudah ada jawapan sekolah dan tidak boleh dipadam. Nyahaktifkan sahaja." };
        }
        await db.delete(mbItem).where(and(eq(mbItem.id, itemId), eq(mbItem.borangId, sah.borang.id)));
        await selepasUbah(token, sah.borang);
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal memadam perkara.");
  }
}

export async function urusSusunItemMb(
  token: string,
  itemId: string,
  arah: "naik" | "turun",
): Promise<UrusMbResult> {
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const semua = await listItem(sah.borang.id);
        const idx = semua.findIndex((p) => p.id === itemId);
        const sasaran = arah === "naik" ? idx - 1 : idx + 1;
        if (idx < 0 || sasaran < 0 || sasaran >= semua.length) return { ok: true };
        [semua[idx], semua[sasaran]] = [semua[sasaran]!, semua[idx]!];
        await db.transaction(async (tx) => {
          for (let i = 0; i < semua.length; i += 1) {
            if (semua[i]!.sort === i + 1) continue;
            await tx.update(mbItem).set({ sort: i + 1 }).where(eq(mbItem.id, semua[i]!.id));
          }
        });
        await selepasUbah(token, sah.borang);
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal menyusun semula.");
  }
}

const importSchema = z.object({
  mod: z.enum(["tambah", "ganti"]),
  items: z.array(itemInputSchema).min(1, "Tiada perkara untuk diimport.").max(200),
});

/**
 * Import pukal (sudah ditafsir & disemak di pelayar; disahkan semula di sini).
 * `ganti` = padam semua perkara sedia ada dahulu — hanya dibenarkan jika belum ada jawapan.
 */
export async function urusImportItemMb(
  token: string,
  raw: { mod: "tambah" | "ganti"; items: ItemInput[] },
): Promise<UrusMbResult> {
  const parsed = importSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data import tidak sah." };
  const { mod, items } = parsed.data;
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const { borang } = sah;
        const tiada = await kodSekolahTiada([...new Set(items.flatMap((it) => it.sekolahKhusus))]);
        if (tiada.length > 0) return { ok: false, error: `Kod sekolah tidak dijumpai: ${tiada.join(", ")}.` };

        if (mod === "ganti") {
          const [ada] = await db
            .select({ id: mbJawapan.id })
            .from(mbJawapan)
            .where(eq(mbJawapan.borangId, borang.id))
            .limit(1);
          if (ada) {
            return { ok: false, error: "Sudah ada jawapan sekolah — perkara tidak boleh diganti. Pilih \"Tambah\"." };
          }
          if (items.length > borang.hadItem) {
            return { ok: false, error: `Melebihi had ${borang.hadItem} perkara.` };
          }
          await db.transaction(async (tx) => {
            await tx.delete(mbItem).where(eq(mbItem.borangId, borang.id));
            await tx.insert(mbItem).values(items.map((it, i) => ({ ...it, borangId: borang.id, sort: i + 1 })));
          });
        } else {
          const { jumlah, maksSort } = await bilItem(borang.id);
          if (jumlah + items.length > borang.hadItem) {
            return {
              ok: false,
              error: `Melebihi had ${borang.hadItem} perkara (sedia ada ${jumlah}, import ${items.length}).`,
            };
          }
          await db
            .insert(mbItem)
            .values(items.map((it, i) => ({ ...it, borangId: borang.id, sort: maksSort + i + 1 })));
        }
        await selepasUbah(token, borang);
        return { ok: true, bil: items.length };
      })(),
      15_000,
    );
  } catch (e) {
    return ralat(e, "Gagal mengimport perkara.");
  }
}

/* ================================ Sekolah ================================ */

/** Jana nombor tiket baharu bagi sekolah yang kehilangan tiket (tiket lama tidak sah lagi). */
export async function urusJanaTiketMb(token: string, schoolCode: string): Promise<UrusMbResult> {
  const kod = String(schoolCode ?? "").trim().toUpperCase().slice(0, 20);
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const tiket = janaTiket();
        const [row] = await db
          .update(mbJawapan)
          .set({ receiptToken: tiket, updatedAt: new Date() })
          .where(and(eq(mbJawapan.borangId, sah.borang.id), eq(mbJawapan.schoolCode, kod)))
          .returning({ id: mbJawapan.id });
        if (!row) return { ok: false, error: "Sekolah ini belum menghantar." };
        await selepasUbah(token, sah.borang);
        return { ok: true, tiket };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal menjana tiket.");
  }
}

/* ============================ Mod pembentangan ============================ */

type HasilPentas<T> = ({ ok: true } & T) | { ok: false; error: string };

/** Data penuh mod pembentangan (baca sahaja — juga semasa digantung). */
export async function urusDataPentasMb(token: string): Promise<HasilPentas<{ data: DataPentas }>> {
  try {
    return await withDbTimeout(
      (async () => {
        const borang = await getBorangByToken(String(token ?? ""));
        if (!borang) return { ok: false as const, error: MESEJ_PAUTAN_URUS_TIDAK_SAH };
        return { ok: true as const, data: await muatDataPentasMb(borang) };
      })(),
      12_000,
    );
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal memuat data." };
  }
}

/** Tandatangan ringan untuk polling mod pembentangan. */
export async function urusVersiPentasMb(token: string): Promise<HasilPentas<{ versi: VersiPentas }>> {
  try {
    return await withDbTimeout(
      (async () => {
        const borang = await getBorangByToken(String(token ?? ""));
        if (!borang) return { ok: false as const, error: MESEJ_PAUTAN_URUS_TIDAK_SAH };
        const versi = await versiPentasMb(borang.id);
        return versi ? { ok: true as const, versi } : { ok: false as const, error: "Borang tidak dijumpai." };
      })(),
    );
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal menyemak data." };
  }
}

/** ★ Sorotan satu jawapan (tanda untuk dibaca/dipaparkan semasa pembentangan). */
export async function urusSorotanMb(token: string, itemId: string, dipilih: boolean): Promise<UrusMbResult> {
  if (!UUID.test(String(itemId ?? ""))) return { ok: false, error: "Jawapan tidak dijumpai." };
  try {
    return await withDbTimeout(
      (async () => {
        const sah = await sahkanUrus(token);
        if (!sah.ok) return sah;
        const ada = await tetapkanSorotanMb(itemId, dipilih, sah.borang.id);
        if (!ada) return { ok: false, error: "Jawapan tidak dijumpai." };
        revalidatePath(laluanUrus(token));
        return { ok: true };
      })(),
    );
  } catch (e) {
    return ralat(e, "Gagal mengemas kini sorotan.");
  }
}
