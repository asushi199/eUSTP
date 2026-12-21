"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { normalizeZonCoe, resolveDpdSelection } from "@/lib/laporan/dpd-options";
import {
  PELAPOR_JAWATAN_MAX,
  PELAPOR_KATEGORI_INFO,
  PELAPOR_NAMA_MAX,
  isPelaporKategori,
  type PelaporKategori,
} from "@/lib/laporan/pelapor";
import {
  LAPORAN_MAX_PHOTOS,
  LAPORAN_MIN_PHOTOS,
  type LaporanModul,
} from "@/lib/laporan/photos";
import { getSchoolReporterName } from "@/lib/laporan/queries";
import {
  LAPORAN_PHOTO_MAX_BYTES,
  detectLaporanImageType,
  dpdFormSchema,
  pssFormSchema,
} from "@/lib/laporan/validation";
import { requireKandunganAccess } from "@/lib/rbac";
import { laporanDpd, laporanPhotos, laporanPss, schools } from "@/lib/schema";
import {
  deleteLaporanPhotoFromStorage,
  isLaporanStorageConfigured,
  uploadLaporanPhoto,
} from "@/lib/storage";

/* ----------------------------- helpers ----------------------------- */

function textField(value: FormDataEntryValue | null, max = 8000): string {
  return String(value ?? "").trim().slice(0, max);
}

type ValidatedPhoto = {
  buffer: Buffer;
  type: string;
  name: string;
};

async function extractAndValidatePhotos(
  formData: FormData,
): Promise<{ ok: true; files: ValidatedPhoto[] } | { ok: false; error: string }> {
  const rawFiles = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (rawFiles.length < LAPORAN_MIN_PHOTOS) {
    return {
      ok: false,
      error: `Sila muat naik sekurang-kurangnya ${LAPORAN_MIN_PHOTOS} gambar program (format landskap).`,
    };
  }
  if (rawFiles.length > LAPORAN_MAX_PHOTOS) {
    return {
      ok: false,
      error: `Maksimum ${LAPORAN_MAX_PHOTOS} gambar sahaja dibenarkan.`,
    };
  }

  const files: ValidatedPhoto[] = [];
  for (let i = 0; i < rawFiles.length; i++) {
    const file = rawFiles[i]!;
    if (file.size > LAPORAN_PHOTO_MAX_BYTES) {
      return {
        ok: false,
        error: `Gambar ${i + 1} melebihi 4 MB selepas mampatan. Sila pilih gambar lebih kecil.`,
      };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectLaporanImageType(buffer);
    if (!detected || (detected.ext !== "jpg" && detected.ext !== "png")) {
      return {
        ok: false,
        error: `Gambar ${i + 1} mesti dalam format JPG atau PNG.`,
      };
    }
    files.push({
      buffer,
      type: detected.mime,
      name: `gambar-${i + 1}.${detected.ext}`,
    });
  }
  return { ok: true, files };
}

/** Muat naik ke Google Drive dengan pembersihan automatik jika salah satu gagal. */
async function uploadPhotosWithRollback(
  modul: LaporanModul,
  laporanId: number,
  tarikh: string,
  program: string,
  files: ValidatedPhoto[],
): Promise<{ ok: true; uploaded: { path: string; publicUrl: string }[] } | { ok: false; error: string }> {
  if (!isLaporanStorageConfigured()) {
    return {
      ok: false,
      error: "Muat naik gambar belum tersedia buat masa ini. Sila hubungi pentadbir USTP.",
    };
  }

  const uploaded: { path: string; publicUrl: string }[] = [];
  try {
    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      const res = await uploadLaporanPhoto(f, {
        modul,
        laporanId,
        tarikh,
        program,
        index: i + 1,
      });
      uploaded.push(res);
    }
    return { ok: true, uploaded };
  } catch (e) {
    await Promise.all(uploaded.map((p) => deleteLaporanPhotoFromStorage(p.path)));
    return {
      ok: false,
      error:
        e instanceof Error && e.message
          ? `Gagal memuat naik gambar: ${e.message}`
          : "Gagal memuat naik gambar ke Google Drive. Sila cuba lagi.",
    };
  }
}

/**
 * Tentukan pelapor daripada borang. GPICT/GPM/GP DELIMa sentiasa dibaca semula
 * daripada Direktori Sekolah di pelayan (bukan dipercayai daripada klien);
 * "Lain-lain" mengambil nama & jawatan yang ditaip sendiri.
 */
async function resolvePelapor(
  formData: FormData,
  schoolCode: string,
): Promise<
  | { ok: true; kategori: PelaporKategori; nama: string; jawatan: string }
  | { ok: false; error: string }
> {
  const kategori = textField(formData.get("kategoriPelapor"), 20);
  if (!isPelaporKategori(kategori)) {
    return { ok: false, error: "Sila pilih identiti pelapor." };
  }

  if (kategori === "LAIN") {
    const nama = textField(formData.get("namaPelaporLain"), PELAPOR_NAMA_MAX).replace(/\s+/g, " ");
    const jawatan = textField(formData.get("jawatanPelaporLain"), PELAPOR_JAWATAN_MAX).replace(
      /\s+/g,
      " ",
    );
    if (nama.length < 3) return { ok: false, error: "Sila isi nama penuh pelapor." };
    if (jawatan.length < 2) return { ok: false, error: "Sila isi jawatan pelapor." };
    return { ok: true, kategori, nama, jawatan };
  }

  const short = PELAPOR_KATEGORI_INFO[kategori].short;
  const nama = await getSchoolReporterName(schoolCode, kategori);
  if (!nama) {
    return {
      ok: false,
      error: `Nama ${short} bagi sekolah ini belum direkodkan dalam Direktori Sekolah. Kemas kini Direktori Sekolah atau pilih identiti lain.`,
    };
  }
  return { ok: true, kategori, nama, jawatan: short };
}

function revalidateLaporan(modul: LaporanModul) {
  revalidateTag(modul === "dpd" ? CACHE_TAGS.laporanDpd : CACHE_TAGS.laporanPss);
  revalidatePath(modul === "dpd" ? "/laporan-dpd" : "/laporan-pss");
  revalidatePath(modul === "dpd" ? "/laporan-dpd/senarai" : "/laporan-pss/senarai");
  revalidatePath(modul === "dpd" ? "/admin/laporan-dpd" : "/admin/laporan-pss");
  revalidatePath("/statistik");
}

/* ----------------------------- DPD ----------------------------- */

export type CreateLaporanResult = {
  ok: boolean;
  id?: number;
  error?: string;
};

export async function createLaporanDpd(formData: FormData): Promise<CreateLaporanResult> {
  const parsed = dpdFormSchema.safeParse({
    tarikh: textField(formData.get("tarikh"), 10),
    schoolCode: textField(formData.get("schoolCode"), 20),
    zon: textField(formData.get("zon"), 60),
    namaProgram: textField(formData.get("namaProgram"), 300),
    lokasiKategori: textField(formData.get("lokasiKategori"), 60),
    lokasiLain: textField(formData.get("lokasiLain"), 250),
    jenisProgram: textField(formData.get("jenisProgram"), 200),
    bilMurid: textField(formData.get("bilMurid"), 10) || "0",
    bilGuru: textField(formData.get("bilGuru"), 10) || "0",
    bilPentadbir: textField(formData.get("bilPentadbir"), 10) || "0",
    bilSwasta: textField(formData.get("bilSwasta"), 10) || "0",
    terasKod: textField(formData.get("terasKod"), 20),
    strategiKod: textField(formData.get("strategiKod"), 20),
    inisiatifKod: textField(formData.get("inisiatifKod"), 20),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Sila semak semua medan wajib." };
  }
  const base = parsed.data;
  const resolvedTeras = resolveDpdSelection(base.terasKod, base.strategiKod, base.inisiatifKod);
  if (!resolvedTeras) {
    return { ok: false, error: "Gabungan Teras, Strategi dan Inisiatif tidak sah." };
  }

  const photoCheck = await extractAndValidatePhotos(formData);
  if (!photoCheck.ok) return { ok: false, error: photoCheck.error };

  const school = await db.query.schools.findFirst({
    where: eq(schools.code, base.schoolCode),
  });
  if (!school) return { ok: false, error: "Sekolah tidak dijumpai." };

  const pelapor = await resolvePelapor(formData, school.code);
  if (!pelapor.ok) return { ok: false, error: pelapor.error };

  const lokasiFull =
    base.lokasiKategori === "LAIN-LAIN" ? base.lokasiLain : base.lokasiKategori;
  const zonValue = base.zon || normalizeZonCoe(school.zone);

  const [row] = await db
    .insert(laporanDpd)
    .values({
      tarikh: base.tarikh,
      schoolCode: school.code,
      zon: zonValue,
      organisasi: `${school.code} ${school.name}`,
      namaProgram: base.namaProgram,
      lokasiKategori: base.lokasiKategori,
      lokasi: lokasiFull,
      jenisProgram: base.jenisProgram,
      bilMurid: base.bilMurid,
      bilGuru: base.bilGuru,
      bilPentadbir: base.bilPentadbir,
      bilSwasta: base.bilSwasta,
      terasKod: resolvedTeras.teras.kod,
      strategiKod: resolvedTeras.strategi.kod,
      inisiatifKod: resolvedTeras.inisiatif.kod,
      teras: resolvedTeras.teras.fullLabel,
      strategi: resolvedTeras.strategi.label,
      inisiatif: resolvedTeras.inisiatif.label,
      namaPelapor: pelapor.nama,
      jawatanPelapor: pelapor.jawatan,
      kategoriPelapor: pelapor.kategori,
      emailPelapor: "",
    })
    .returning({ id: laporanDpd.id });

  const uploadRes = await uploadPhotosWithRollback(
    "dpd",
    row.id,
    base.tarikh,
    base.namaProgram,
    photoCheck.files,
  );
  if (!uploadRes.ok) {
    await db.delete(laporanDpd).where(eq(laporanDpd.id, row.id));
    return { ok: false, error: uploadRes.error };
  }

  await db.insert(laporanPhotos).values(
    uploadRes.uploaded.map((p, idx) => ({
      modul: "dpd" as const,
      laporanId: row.id,
      storagePath: p.path,
      publicUrl: p.publicUrl,
      sortOrder: idx + 1,
    })),
  );

  revalidateLaporan("dpd");
  return { ok: true, id: row.id };
}

/* ----------------------------- PSS ----------------------------- */

export async function createLaporanPss(formData: FormData): Promise<CreateLaporanResult> {
  const parsed = pssFormSchema.safeParse({
    schoolCode: textField(formData.get("schoolCode"), 20),
    zon: textField(formData.get("zon"), 60),
    dimensi: textField(formData.get("dimensi"), 60),
    namaProgram: textField(formData.get("namaProgram"), 300),
    tarikhMula: textField(formData.get("tarikhMula"), 10),
    tarikhTamat: textField(formData.get("tarikhTamat"), 10),
    tempoh: textField(formData.get("tempoh"), 100),
    bilGuru: textField(formData.get("bilGuru"), 10) || "0",
    bilMurid: textField(formData.get("bilMurid"), 10) || "0",
    objektif: textField(formData.get("objektif"), 5000),
    ringkasan: textField(formData.get("ringkasan"), 8000),
    impak: textField(formData.get("impak"), 5000),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Sila semak semua medan wajib." };
  }
  const base = parsed.data;

  const photoCheck = await extractAndValidatePhotos(formData);
  if (!photoCheck.ok) return { ok: false, error: photoCheck.error };

  const school = await db.query.schools.findFirst({
    where: eq(schools.code, base.schoolCode),
  });
  if (!school) return { ok: false, error: "Sekolah tidak dijumpai." };

  const pelapor = await resolvePelapor(formData, school.code);
  if (!pelapor.ok) return { ok: false, error: pelapor.error };

  const zonValue = base.zon || normalizeZonCoe(school.zone);

  const [row] = await db
    .insert(laporanPss)
    .values({
      schoolCode: school.code,
      schoolName: school.name,
      zon: zonValue,
      dimensi: base.dimensi,
      namaProgram: base.namaProgram,
      tarikhMula: base.tarikhMula,
      tarikhTamat: base.tarikhTamat,
      tempoh: base.tempoh,
      pelapor: pelapor.nama,
      jawatan: pelapor.jawatan,
      kategoriPelapor: pelapor.kategori,
      bilGuru: base.bilGuru,
      bilMurid: base.bilMurid,
      objektif: base.objektif,
      ringkasan: base.ringkasan,
      impak: base.impak,
    })
    .returning({ id: laporanPss.id });

  const uploadRes = await uploadPhotosWithRollback(
    "pss",
    row.id,
    base.tarikhMula,
    base.namaProgram,
    photoCheck.files,
  );
  if (!uploadRes.ok) {
    await db.delete(laporanPss).where(eq(laporanPss.id, row.id));
    return { ok: false, error: uploadRes.error };
  }

  await db.insert(laporanPhotos).values(
    uploadRes.uploaded.map((p, idx) => ({
      modul: "pss" as const,
      laporanId: row.id,
      storagePath: p.path,
      publicUrl: p.publicUrl,
      sortOrder: idx + 1,
    })),
  );

  revalidateLaporan("pss");
  return { ok: true, id: row.id };
}

/* ----------------------------- Admin ----------------------------- */

const statusSchema = z.enum(["BARU", "DISEMAK", "SELESAI"]);

export async function updateLaporanStatus(
  modul: LaporanModul,
  id: number,
  status: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireKandunganAccess();
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: "Status tidak sah." };

  if (modul === "dpd") {
    await db
      .update(laporanDpd)
      .set({ status: parsed.data, updatedAt: new Date() })
      .where(eq(laporanDpd.id, id));
  } else {
    await db
      .update(laporanPss)
      .set({ status: parsed.data, updatedAt: new Date() })
      .where(eq(laporanPss.id, id));
  }
  revalidateLaporan(modul);
  return { ok: true };
}

export async function deleteLaporan(
  modul: LaporanModul,
  id: number,
): Promise<{ ok: boolean; error?: string }> {
  await requireKandunganAccess();

  const photos = await db
    .select()
    .from(laporanPhotos)
    .where(and(eq(laporanPhotos.modul, modul), eq(laporanPhotos.laporanId, id)));

  if (modul === "dpd") {
    await db.delete(laporanDpd).where(eq(laporanDpd.id, id));
  } else {
    await db.delete(laporanPss).where(eq(laporanPss.id, id));
  }
  await db
    .delete(laporanPhotos)
    .where(and(eq(laporanPhotos.modul, modul), eq(laporanPhotos.laporanId, id)));

  for (const p of photos) {
    void deleteLaporanPhotoFromStorage(p.storagePath);
  }

  revalidateLaporan(modul);
  return { ok: true };
}
