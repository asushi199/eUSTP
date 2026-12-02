"use server";

/** Tindakan AWAM alat Maklum Balas Sekolah: hantar jawapan, gambar bukti, prefill PGB, draf. */

import { randomBytes } from "crypto";
import { revalidateTag } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, withDbTimeout } from "@/lib/db";
import { mbDraf, mbJawapan, mbJawapanItem } from "@/lib/schema";
import {
  deleteLaporanPhotoViaGas,
  isGasStorageConfigured,
  uploadFileViaGas,
} from "@/lib/gas-upload";
import { borangTerbuka, isModBukti } from "@/lib/maklum-balas/enums";
import {
  getBorangAwamCached,
  getBorangByKodAwam,
  getJawapanBySchool,
  getNamaPgb,
  getSchoolByCode,
  listItem,
  tagBorangMb,
  type BorangRow,
} from "@/lib/maklum-balas/queries";
import {
  isRalatTimeoutDb,
  MESEJ_DB_PERLAHAN,
  MESEJ_PENGHANTARAN_TIDAK_PASTI,
  MESEJ_RALAT_UMUM,
} from "@/lib/maklum-balas/ralat";
import { itemUntukSekolah } from "@/lib/maklum-balas/sasaran";
import { janaTiket, selesaikanFotoBukti, tandatanganFoto } from "@/lib/maklum-balas/token";
import {
  FOTO_BUKTI_MAKS_BYTE,
  sahkanJawapan,
  urlFotoBukti,
  type JawapanData,
} from "@/lib/maklum-balas/validation";
import { jawatanPgb } from "@/lib/sekolah/jawatan-pgb";
import { kenalJenisSekolah } from "@/lib/sekolah/jenis-sekolah";

export type HantarMbResult = {
  ok: boolean;
  error?: string;
  receiptToken?: string;
  schoolCode?: string;
};

const payloadSchema = z.object({
  kodAwam: z.string().min(1).max(12),
  schoolCode: z.string().min(1).max(20),
  namaPengisi: z.string().max(400),
  jawatanPengisi: z.string().max(400),
  receiptToken: z.string().max(64).optional(),
  items: z
    .array(
      z.object({
        itemId: z.string().max(64),
        status: z.string().max(40),
        catatan: z.string().max(4000),
        pautanBukti: z.string().max(1000),
        fotoBukti: z.array(z.string().max(200)).max(10).optional(),
      }),
    )
    .max(200),
});

export type JawapanPayload = z.infer<typeof payloadSchema>;

function tetapanDari(b: BorangRow) {
  return {
    catatanMin: b.catatanMin,
    modBukti: isModBukti(b.modBukti) ? b.modBukti : ("PILIHAN" as const),
    bolehGambar: b.bolehGambar,
  };
}

type Persediaan =
  | {
      ok: true;
      borang: BorangRow;
      school: { code: string; name: string; zone: string };
      data: JawapanData;
      receiptInput: string;
    }
  | { ok: false; error: string };

/** Semak muatan + sahkan terhadap perkara aktif yang terpakai kepada sekolah (data segar, bukan cache). */
async function sediakanSimpan(raw: unknown): Promise<Persediaan> {
  const parsed = payloadSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Input tidak sah." };
  const payload = parsed.data;

  const borang = await getBorangByKodAwam(payload.kodAwam.trim().toUpperCase());
  if (!borang) return { ok: false, error: "Borang tidak dijumpai." };

  const school = await getSchoolByCode(payload.schoolCode.trim().toUpperCase());
  if (!school) return { ok: false, error: "Kod sekolah tidak dijumpai dalam direktori." };

  const items = (await listItem(borang.id)).filter((p) => p.aktif);
  const terpakai = itemUntukSekolah(items, school);
  if (terpakai.length === 0) return { ok: false, error: "Tiada perkara untuk sekolah ini." };

  const sah = sahkanJawapan(
    { namaPengisi: payload.namaPengisi, jawatanPengisi: payload.jawatanPengisi, items: payload.items },
    terpakai.map((p) => ({ id: p.id, bil: p.bil })),
    tetapanDari(borang),
  );
  if (!sah.ok) return { ok: false, error: sah.error };

  return {
    ok: true,
    borang,
    school,
    data: sah.data,
    receiptInput: (payload.receiptToken ?? "").trim().toUpperCase(),
  };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function simpanItem(tx: Tx, jawapanId: string, data: JawapanData) {
  if (data.items.length === 0) return;
  await tx
    .insert(mbJawapanItem)
    .values(
      data.items.map((it) => ({
        jawapanId,
        itemId: it.itemId,
        status: it.status,
        catatan: it.catatan,
        pautanBukti: it.pautanBukti,
        fotoBukti: it.fotoBukti,
      })),
    )
    .onConflictDoUpdate({
      target: [mbJawapanItem.jawapanId, mbJawapanItem.itemId],
      set: {
        status: sql`excluded.status`,
        catatan: sql`excluded.catatan`,
        pautanBukti: sql`excluded.pautan_bukti`,
        fotoBukti: sql`excluded.foto_bukti`,
      },
    });
}

/** Tukar token gambar kepada path Drive yang dipercayai; null jika ada gambar tidak sah. */
function selesaikanData(
  data: JawapanData,
  lama: { items: { fotoBukti: string[] }[] } | null,
): JawapanData | null {
  const sediaAda = new Set((lama?.items ?? []).flatMap((it) => it.fotoBukti));
  const items: JawapanData["items"] = [];
  for (const it of data.items) {
    const fotoBukti = selesaikanFotoBukti(it.fotoBukti, sediaAda);
    if (!fotoBukti) return null;
    items.push({ ...it, fotoBukti });
  }
  return { ...data, items };
}

const MESEJ_FOTO_TIDAK_SAH = "Gambar bukti tidak sah. Sila buang dan muat naik semula gambar.";
const MESEJ_SUDAH_HANTAR = "Sekolah ini sudah menghantar. Sila masukkan nombor tiket untuk mengemaskini.";

function fotoDibuang(lama: { items: { fotoBukti: string[] }[] } | null, baharu: JawapanData): string[] {
  const kekal = new Set(baharu.items.flatMap((it) => it.fotoBukti));
  return (lama?.items ?? []).flatMap((it) => it.fotoBukti).filter((p) => !kekal.has(p));
}

/** Buang fail Drive yatim (best-effort). */
async function buangFotoDrive(paths: string[]) {
  if (paths.length === 0) return;
  await Promise.all(paths.map((p) => deleteLaporanPhotoViaGas(p).catch(() => false)));
}

/** Hantar atau kemas kini jawapan (awam). Kemas kini wajib nombor tiket; ditolak bila ditutup. */
export async function hantarJawapanMb(payload: JawapanPayload): Promise<HantarMbResult> {
  // Fasa 1: bacaan sahaja — timeout selamat diulang.
  let siap: Persediaan;
  try {
    siap = await withDbTimeout(sediakanSimpan(payload));
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : MESEJ_RALAT_UMUM };
  }
  if (!siap.ok) return { ok: false, error: siap.error };
  const { borang, school, receiptInput } = siap;
  if (!borangTerbuka(borang)) return { ok: false, error: "Borang ini sudah ditutup." };

  let fotoUntukDibuang: string[] = [];

  // Fasa 2: tulis. Timeout tidak membatalkan transaksi di pelayan — status tidak pasti.
  const simpan = async (): Promise<HantarMbResult> => {
    const existing = await getJawapanBySchool(borang.id, school.code);
    const now = new Date();
    if (existing && (!receiptInput || receiptInput !== existing.receiptToken.toUpperCase())) {
      return { ok: false, error: MESEJ_SUDAH_HANTAR };
    }
    const data = selesaikanData(siap.data, existing);
    if (!data) return { ok: false, error: MESEJ_FOTO_TIDAK_SAH };

    if (!existing) {
      const tiket = janaTiket();
      const dicipta = await db.transaction(async (tx) => {
        const [j] = await tx
          .insert(mbJawapan)
          .values({
            borangId: borang.id,
            schoolCode: school.code,
            namaPengisi: data.namaPengisi,
            jawatanPengisi: data.jawatanPengisi,
            receiptToken: tiket,
            tarikhHantar: now,
          })
          .onConflictDoNothing()
          .returning({ id: mbJawapan.id });
        if (!j) return false;
        await simpanItem(tx, j.id, data);
        return true;
      });
      if (!dicipta) return { ok: false, error: MESEJ_SUDAH_HANTAR };
      return { ok: true, receiptToken: tiket, schoolCode: school.code };
    }

    await db.transaction(async (tx) => {
      await tx
        .update(mbJawapan)
        .set({
          namaPengisi: data.namaPengisi,
          jawatanPengisi: data.jawatanPengisi,
          tarikhHantar: now,
          updatedAt: now,
        })
        .where(eq(mbJawapan.id, existing.id));
      await simpanItem(tx, existing.id, data);
    });
    fotoUntukDibuang = fotoDibuang(existing, data);
    return { ok: true, receiptToken: existing.receiptToken, schoolCode: school.code };
  };

  try {
    const hasil = await withDbTimeout(simpan());
    if (hasil.ok) {
      revalidateTag(tagBorangMb(borang.kodAwam));
      await buangFotoDrive(fotoUntukDibuang);
      await db
        .delete(mbDraf)
        .where(and(eq(mbDraf.borangId, borang.id), eq(mbDraf.schoolCode, school.code)))
        .catch(() => undefined);
    }
    return hasil;
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: MESEJ_PENGHANTARAN_TIDAK_PASTI };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/* ============================== Gambar bukti ============================== */

/** Jenis gambar sebenar daripada bait permulaan (MIME/nama fail boleh dipalsukan). */
function jenisGambar(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") {
    return "webp";
  }
  return null;
}

export type MuatNaikFotoMbResult = { ok: true; token: string; url: string } | { ok: false; error: string };

/**
 * Muat naik SATU gambar bukti (sudah dimampatkan di pelayar) ke Google Drive
 * `MaklumBalas/<tahun>/<kod borang>/<kod sekolah>`. Hanya bila borang dibuka & gambar dibenarkan.
 * Memulangkan token bertandatangan yang mesti dihantar bersama jawapan.
 */
export async function muatNaikFotoMb(formData: FormData): Promise<MuatNaikFotoMbResult> {
  const fail = formData.get("fail");
  if (!(fail instanceof File) || fail.size === 0) return { ok: false, error: "Sila pilih gambar." };
  if (fail.size > FOTO_BUKTI_MAKS_BYTE) {
    return { ok: false, error: "Gambar terlalu besar (maks 2.5 MB selepas dimampatkan)." };
  }
  if (!isGasStorageConfigured()) {
    return { ok: false, error: "Storan gambar belum dikonfigurasi. Sila guna pautan bukti." };
  }

  let konteks: { tahun: number; kodAwam: string; kod: string } | null;
  try {
    konteks = await withDbTimeout(
      (async () => {
        const data = await getBorangAwamCached(String(formData.get("kodAwam") ?? ""));
        if (!data) return null;
        const b = data.borang;
        if (!borangTerbuka(b) || !b.bolehGambar || b.modBukti === "TIADA") return null;
        const school = await getSchoolByCode(String(formData.get("schoolCode") ?? "").trim().toUpperCase().slice(0, 20));
        return school ? { tahun: b.tahun, kodAwam: b.kodAwam, kod: school.code } : null;
      })(),
    );
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : MESEJ_RALAT_UMUM };
  }
  if (!konteks) return { ok: false, error: "Borang ditutup, gambar tidak dibenarkan atau sekolah tidak sah." };

  const buffer = Buffer.from(await fail.arrayBuffer());
  const jenis = jenisGambar(buffer);
  if (!jenis) return { ok: false, error: "Hanya gambar JPG, PNG atau WEBP dibenarkan." };

  try {
    const fileName = `${konteks.kod}_${randomBytes(6).toString("hex")}.${jenis}`;
    const { path } = await uploadFileViaGas(
      { name: fileName, type: jenis === "jpg" ? "image/jpeg" : `image/${jenis}`, buffer },
      { fileName, subPath: ["MaklumBalas", String(konteks.tahun), konteks.kodAwam, konteks.kod] },
    );
    return { ok: true, token: tandatanganFoto(path), url: urlFotoBukti(path, 400) };
  } catch {
    return { ok: false, error: "Gagal memuat naik gambar. Sila cuba lagi." };
  }
}

/* ============================== Prefill PGB ============================== */

/** Awam: nama PGB (sahaja) daripada direktori + jawatan mengikut jenis sekolah. */
export async function getPrefillPgbMb(schoolCode: string): Promise<{ nama: string; jawatan: string }> {
  const kod = String(schoolCode ?? "").trim().toUpperCase().slice(0, 20);
  if (!kod) return { nama: "", jawatan: "" };
  try {
    return await withDbTimeout(
      (async () => {
        const school = await getSchoolByCode(kod);
        if (!school) return { nama: "", jawatan: "" };
        const nama = await getNamaPgb(school.code);
        return { nama, jawatan: jawatanPgb(kenalJenisSekolah(school.name, school.code), school.name) };
      })(),
    );
  } catch {
    return { nama: "", jawatan: "" };
  }
}

/* ============================== Draf merentas peranti ============================== */

const drafSchema = z.object({
  kodAwam: z.string().min(1).max(12),
  schoolCode: z.string().min(1).max(20),
  namaPengisi: z.string().max(400),
  jawatanPengisi: z.string().max(400),
  jawapan: z
    .record(
      z.string().max(64),
      z.object({
        status: z.string().max(40),
        catatan: z.string().max(4000),
        pautanBukti: z.string().max(1000),
        fotoBukti: z.array(z.string().max(200)).max(10),
      }),
    )
    .refine((r) => Object.keys(r).length <= 200),
});

export type DrafMb = {
  namaPengisi: string;
  jawatanPengisi: string;
  jawapan: Record<string, { status: string; catatan: string; pautanBukti: string; fotoBukti: string[] }>;
  /** ISO — masa terakhir disimpan di pelayan. */
  disimpan: string;
};

const DRAF_MAKS_AKSARA = 400_000;

/** Borang terbuka (cache) dan sekolah belum menghantar → id borang; selain itu null. */
async function borangUntukDraf(kodAwam: string, kod: string): Promise<string | null> {
  const data = await getBorangAwamCached(kodAwam);
  if (!data || !borangTerbuka(data.borang) || !kod) return null;
  if (data.sudahHantar.includes(kod)) return null;
  return data.borang.id;
}

/** Awam: draf sekolah ini di pelayan (null jika tiada / sudah dihantar / ditutup). */
export async function bacaDrafMb(
  kodAwam: string,
  schoolCode: string,
): Promise<{ ok: boolean; draf: DrafMb | null }> {
  const kod = String(schoolCode ?? "").trim().toUpperCase().slice(0, 20);
  try {
    return await withDbTimeout(
      (async () => {
        const borangId = await borangUntukDraf(String(kodAwam ?? ""), kod);
        if (!borangId) return { ok: true, draf: null };
        const [row] = await db
          .select()
          .from(mbDraf)
          .where(and(eq(mbDraf.borangId, borangId), eq(mbDraf.schoolCode, kod)))
          .limit(1);
        if (!row) return { ok: true, draf: null };
        const sah = drafSchema.safeParse({ kodAwam, schoolCode: kod, ...(row.data as object) });
        if (!sah.success) return { ok: true, draf: null };
        return {
          ok: true,
          draf: {
            namaPengisi: sah.data.namaPengisi,
            jawatanPengisi: sah.data.jawatanPengisi,
            jawapan: sah.data.jawapan,
            disimpan: row.updatedAt.toISOString(),
          },
        };
      })(),
    );
  } catch {
    // Gagal baca = draf pelayar sahaja; klien tidak boleh menimpa draf pelayan.
    return { ok: false, draf: null };
  }
}

/** Awam: simpan draf sekolah (menimpa). Ditolak jika sudah menghantar atau ditutup. */
export async function simpanDrafMb(
  raw: z.input<typeof drafSchema>,
): Promise<{ ok: boolean; error?: string; disimpan?: string }> {
  const parsed = drafSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Draf tidak sah." };
  const { kodAwam, schoolCode, ...isi } = parsed.data;
  if (JSON.stringify(isi).length > DRAF_MAKS_AKSARA) return { ok: false, error: "Draf terlalu besar." };
  const kod = schoolCode.trim().toUpperCase();
  try {
    return await withDbTimeout(
      (async () => {
        const borangId = await borangUntukDraf(kodAwam, kod);
        if (!borangId) return { ok: false, error: "Borang ditutup atau sekolah sudah menghantar." };
        const school = await getSchoolByCode(kod);
        if (!school) return { ok: false, error: "Kod sekolah tidak dijumpai." };
        const now = new Date();
        await db
          .insert(mbDraf)
          .values({ borangId, schoolCode: school.code, data: isi, updatedAt: now })
          .onConflictDoUpdate({
            target: [mbDraf.borangId, mbDraf.schoolCode],
            set: { data: isi, updatedAt: now },
          });
        return { ok: true, disimpan: now.toISOString() };
      })(),
    );
  } catch {
    return { ok: false, error: "Draf belum disimpan di pelayan." };
  }
}

/** Awam: padam draf pelayan sekolah ini ("Buang draf" / tersalah pilih sekolah). */
export async function padamDrafMb(kodAwam: string, schoolCode: string): Promise<{ ok: boolean }> {
  const kod = String(schoolCode ?? "").trim().toUpperCase().slice(0, 20);
  if (!kod) return { ok: false };
  try {
    await withDbTimeout(
      (async () => {
        const data = await getBorangAwamCached(String(kodAwam ?? ""));
        if (!data) return;
        await db.delete(mbDraf).where(and(eq(mbDraf.borangId, data.borang.id), eq(mbDraf.schoolCode, kod)));
      })(),
    );
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
