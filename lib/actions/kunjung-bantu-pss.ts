"use server";

import { randomBytes } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db, withDbTimeout } from "@/lib/db";
import { simpanGpTvpss } from "@/lib/direktori/gp-tvpss";
import { deleteLaporanPhotoViaGas, isGasStorageConfigured, uploadFileViaGas } from "@/lib/gas-upload";
import {
  ID_ITEM_SEMAK,
  ITEM_SEMAK,
  PUSINGAN,
  bersihJawapanPss,
  bolehKemaskini,
  huraiSesi,
  itemPerluBaiki,
  kodSesi,
  labelSesi,
  semakLengkapPss,
  sesiDrafPss,
  tanpaTelefon,
  tetapkanPenyelaras,
  type JawapanPss,
  type Pusingan,
  type Semakan,
} from "@/lib/kunjung-bantu-pss/instrumen";
import {
  getDrafPss,
  getGpmPss,
  getRekodPss,
  getSekolah,
  getSesiDibukaPss,
  getSesiPss,
  kiraDataSesiPss,
} from "@/lib/kunjung-bantu-pss/queries";
import { LAPORAN_PHOTO_MAX_BYTES, detectLaporanImageType } from "@/lib/laporan/validation";
import {
  MESEJ_PENGHANTARAN_TIDAK_PASTI,
  MESEJ_RALAT_UMUM,
  isRalatTimeoutDb,
} from "@/lib/mjkd/ralat-db";
import { requireKandunganAccess } from "@/lib/rbac";
import { kunjungBantuDraf, kunjungBantuPss, kunjungBantuPssSesi } from "@/lib/schema";

function kodSekolah(v: unknown): string {
  return String(v ?? "")
    .trim()
    .toUpperCase()
    .slice(0, 20);
}

function sesiDaripada(v: unknown): string {
  const s = String(v ?? "").trim().toUpperCase();
  return huraiSesi(s) ? s : "";
}

function revalidatePss(kod?: string) {
  revalidatePath("/laporan-kunjung-bantu-pss");
  revalidatePath("/laporan-kunjung-bantu-pss/semak");
  revalidatePath("/admin/kunjung-bantu-pss");
  revalidatePath("/admin/kunjung-bantu-pss/sesi");
  if (kod) revalidatePath(`/admin/kunjung-bantu-pss/${kod}`);
}

/** Senarai TVPSS (CoE Media) & Direktori dicache 24 jam — batalkan selepas sekolah menghantar. */
function revalidateTvpss() {
  revalidateTag(CACHE_TAGS.tvpss);
  revalidateTag(CACHE_TAGS.direktori);
  revalidatePath("/direktori");
}

/* ============================ Awam: muat sekolah ============================ */

export type MuatSekolahPssResult = {
  ok: boolean;
  /** Sekolah sudah menghantar bagi sesi ini — borang baharu dikunci (guna nombor tiket). */
  sudahHantar: boolean;
  /** Nama GPM daripada Direktori Sekolah ("" jika belum direkodkan). */
  namaGpm: string;
  /** Direktori ada telefon GPM? (Nombornya sendiri tidak dihantar ke borang awam.) */
  gpmAdaTelefon: boolean;
  /** Draf pelayan (jika belum dihantar). `disimpan` = ISO masa terakhir disimpan. */
  draf: { jawapan: JawapanPss; disimpan: string } | null;
};

/** Awam: dipanggil apabila sekolah/sesi dipilih, dan oleh butang "Muat semula". */
export async function muatSekolahKunjungBantuPss(
  schoolCode: string,
  sesi: string,
): Promise<MuatSekolahPssResult> {
  const kosong = { ok: false, sudahHantar: false, namaGpm: "", gpmAdaTelefon: false, draf: null };
  const kod = kodSekolah(schoolCode);
  const s = sesiDaripada(sesi);
  if (!kod || !s) return kosong;
  try {
    return await withDbTimeout(
      (async () => {
        const sekolah = await getSekolah(kod);
        if (!sekolah) return kosong;
        // BERURUTAN — kolam serverless kecil.
        const rekod = await getRekodPss(kod, s);
        const gpm = await getGpmPss(kod);
        const draf = rekod ? null : await getDrafPss(kod, s);
        return { ok: true, sudahHantar: Boolean(rekod), namaGpm: gpm.nama, gpmAdaTelefon: Boolean(gpm.telefon), draf };
      })(),
    );
  } catch {
    return kosong;
  }
}

/* ============================ Awam: draf pelayan ============================ */

/**
 * Awam: simpan draf sekolah (menimpa) dalam `kunjung_bantu_draf` dengan sesi "PSS:…".
 * Ditolak jika sekolah sudah menghantar bagi sesi itu. Gambar tidak disimpan dalam draf.
 */
export async function simpanDrafKunjungBantuPss(raw: {
  schoolCode: string;
  sesi: string;
  jawapan: unknown;
}): Promise<{ ok: boolean; error?: string; disimpan?: string }> {
  const kod = kodSekolah(raw?.schoolCode);
  const sesi = sesiDaripada(raw?.sesi);
  if (!kod || !sesi) return { ok: false, error: "Draf tidak sah." };
  const data = tanpaTelefon(bersihJawapanPss(raw?.jawapan));
  try {
    return await withDbTimeout(
      (async () => {
        const dibuka = await getSesiDibukaPss();
        if (dibuka?.kod !== sesi) return { ok: false, error: "Sesi ini tidak dibuka untuk pengisian." };
        const sekolah = await getSekolah(kod);
        if (!sekolah) return { ok: false, error: "Kod sekolah tidak dijumpai." };
        if (await getRekodPss(kod, sesi)) return { ok: false, error: "Sekolah ini sudah menghantar." };
        const now = new Date();
        const sesiDraf = sesiDrafPss(sesi);
        await db
          .insert(kunjungBantuDraf)
          .values({ sesi: sesiDraf, schoolCode: kod, data, updatedAt: now })
          .onConflictDoUpdate({
            target: [kunjungBantuDraf.sesi, kunjungBantuDraf.schoolCode],
            set: { data, updatedAt: now },
          });
        return { ok: true, disimpan: now.toISOString() };
      })(),
    );
  } catch {
    return { ok: false, error: "Draf belum disimpan di pelayan." };
  }
}

/** Awam: buang draf pelayan (butang "Buang draf"). */
export async function padamDrafKunjungBantuPss(schoolCode: string, sesi: string): Promise<{ ok: boolean }> {
  const kod = kodSekolah(schoolCode);
  const s = sesiDaripada(sesi);
  if (!kod || !s) return { ok: false };
  try {
    await withDbTimeout(
      db
        .delete(kunjungBantuDraf)
        .where(and(eq(kunjungBantuDraf.sesi, sesiDrafPss(s)), eq(kunjungBantuDraf.schoolCode, kod))),
    );
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/* ============================ Awam: hantar / kemaskini ============================ */

export type HantarPssResult = {
  ok: boolean;
  error?: string;
  receiptToken?: string;
  schoolCode?: string;
  sesi?: string;
};

async function ambilGambar(
  formData: FormData,
): Promise<{ ok: true; file: { name: string; type: string; buffer: Buffer } | null } | { ok: false; error: string }> {
  const raw = formData.get("gambar");
  if (!(raw instanceof File) || raw.size === 0) return { ok: true, file: null };
  if (raw.size > LAPORAN_PHOTO_MAX_BYTES) {
    return { ok: false, error: "Gambar melebihi 4 MB selepas mampatan. Sila pilih gambar lebih kecil." };
  }
  const buffer = Buffer.from(await raw.arrayBuffer());
  const jenis = detectLaporanImageType(buffer);
  if (!jenis) return { ok: false, error: "Gambar mesti dalam format JPG, PNG atau WebP." };
  return { ok: true, file: { name: `pss.${jenis.ext}`, type: jenis.mime, buffer } };
}

/**
 * Hantar (baharu) atau kemas kini (wajib nombor tiket). Borang dihantar sebagai FormData:
 * schoolCode, sesi, receiptToken (pilihan), data (JSON JawapanPss), gambar (fail, pilihan
 * semasa kemaskini). Rekod yang sudah disahkan dikunci.
 */
export async function hantarKunjungBantuPss(formData: FormData): Promise<HantarPssResult> {
  const kod = kodSekolah(formData.get("schoolCode"));
  const sesi = sesiDaripada(formData.get("sesi"));
  if (!kod || !sesi) return { ok: false, error: "Input tidak sah." };
  let jawapanMentah: unknown;
  try {
    jawapanMentah = JSON.parse(String(formData.get("data") ?? "{}"));
  } catch {
    return { ok: false, error: "Input tidak sah." };
  }
  const jawapanBorang = bersihJawapanPss(jawapanMentah);
  const resit = String(formData.get("receiptToken") ?? "")
    .trim()
    .toUpperCase();
  const gambar = await ambilGambar(formData);
  if (!gambar.ok) return { ok: false, error: gambar.error };

  // Bekas (bukan `let`) supaya keadaan muat naik dapat dibaca selepas closure `simpan`.
  const muat: { fail: { path: string; publicUrl: string } | null } = { fail: null };

  const simpan = async (): Promise<HantarPssResult> => {
    const sekolah = await getSekolah(kod);
    if (!sekolah) return { ok: false, error: "Kod sekolah tidak dijumpai dalam direktori." };
    // Nama GPM sentiasa dibaca semula daripada Direktori — bukan dipercayai daripada klien.
    const gpm = await getGpmPss(kod);
    const namaPelapor = gpm.nama;
    if (!namaPelapor) {
      return {
        ok: false,
        error:
          "Nama GPM bagi sekolah ini belum direkodkan dalam Direktori Sekolah. Kemas kini Direktori Sekolah dahulu.",
      };
    }
    const sedia = await getRekodPss(kod, sesi);
    // Sesi dibuka/ditutup oleh admin. Hantaran baharu hanya untuk sesi yang dibuka; rekod sedia
    // ada dalam sesi ditutup masih boleh dibaiki jika PPD meminta pembetulan.
    const dibuka = (await getSesiDibukaPss())?.kod === sesi;
    if (!sedia && !dibuka) {
      return { ok: false, error: `${labelSesi(sesi)} tidak dibuka untuk pengisian.` };
    }
    if (sedia && sedia.status !== "DISAHKAN" && !bolehKemaskini(dibuka, sedia.status)) {
      return {
        ok: false,
        error: `${labelSesi(sesi)} telah ditutup. Rekod hanya boleh dikemas kini jika PPD meminta pembetulan.`,
      };
    }
    const jawapan = tetapkanPenyelaras(jawapanBorang, {
      nama: gpm.nama,
      adaTelefon: Boolean(gpm.telefon),
    });
    const ralat = semakLengkapPss(
      jawapan,
      Boolean(gambar.file || sedia?.gambarPath),
      Boolean(gpm.telefon),
    );
    if (ralat) return { ok: false, error: ralat };

    if (sedia) {
      if (!resit || resit !== sedia.receiptToken.toUpperCase()) {
        return {
          ok: false,
          error: "Sekolah ini sudah menghantar bagi sesi ini. Sila guna nombor tiket untuk mengemaskini.",
        };
      }
      if (sedia.status === "DISAHKAN") {
        return {
          ok: false,
          error:
            "Rekod ini telah disahkan oleh PPD dan dikunci. Hubungi USTP PPD Manjung jika perlu dibuka semula.",
        };
      }
    }

    if (gambar.file) {
      if (!isGasStorageConfigured()) {
        return { ok: false, error: "Muat naik gambar belum tersedia. Sila hubungi pentadbir USTP." };
      }
      const h = huraiSesi(sesi)!;
      muat.fail = await uploadFileViaGas(gambar.file, {
        fileName: `${sesi}_${kod}_PSS_${Date.now().toString(36)}.${gambar.file.name.split(".").pop()}`,
        subPath: [String(h.tahun), "KUNJUNG-BANTU-PSS"],
      });
    }

    const now = new Date();
    const gpTvpss = {
      schoolCode: kod,
      nama: jawapan.guruTvpss,
      telefon: jawapan.telGuruTvpss || (jawapan.penyelarasTvpss === "GPM" ? gpm.telefon : ""),
      penghantar: namaPelapor,
    };
    if (!sedia) {
      const token = randomBytes(8).toString("hex").toUpperCase();
      const baru = await db.transaction(async (tx) => {
        const [r] = await tx
          .insert(kunjungBantuPss)
          .values({
            sesi,
            schoolCode: kod,
            namaPelapor,
            jawapan,
            gambarPath: muat.fail?.path ?? "",
            gambarUrl: muat.fail?.publicUrl ?? "",
            receiptToken: token,
            status: "DIHANTAR",
            tarikhHantar: now,
          })
          .onConflictDoNothing()
          .returning({ id: kunjungBantuPss.id });
        if (r) await simpanGpTvpss(tx, gpTvpss);
        return r;
      });
      if (!baru) {
        return {
          ok: false,
          error: "Sekolah ini sudah menghantar bagi sesi ini. Sila guna nombor tiket untuk mengemaskini.",
        };
      }
      return { ok: true, receiptToken: token, schoolCode: kod, sesi };
    }

    // Hantar semula selepas pembetulan → kembali "menunggu semakan"; semakan pegawai dikekalkan.
    // Direktori hanya ditulis jika guru/telefon dalam borang berubah — Direktori mungkin sudah
    // dikemas kini terus selepas hantaran lepas dan tidak patut ditimpa dengan data lama.
    const guruBerubah =
      jawapan.penyelarasTvpss !== sedia.jawapan.penyelarasTvpss ||
      jawapan.guruTvpss !== sedia.jawapan.guruTvpss ||
      jawapan.telGuruTvpss !== sedia.jawapan.telGuruTvpss;
    await db.transaction(async (tx) => {
      await tx
        .update(kunjungBantuPss)
        .set({
          namaPelapor,
          jawapan,
          ...(muat.fail ? { gambarPath: muat.fail.path, gambarUrl: muat.fail.publicUrl } : {}),
          status: "DIHANTAR",
          tarikhHantar: now,
          updatedAt: now,
        })
        .where(eq(kunjungBantuPss.id, sedia.id));
      if (guruBerubah) await simpanGpTvpss(tx, gpTvpss);
    });
    if (muat.fail && sedia.gambarPath) void deleteLaporanPhotoViaGas(sedia.gambarPath);
    return { ok: true, receiptToken: sedia.receiptToken, schoolCode: kod, sesi };
  };

  try {
    const hasil = await withDbTimeout(simpan(), 60_000);
    if (!hasil.ok && muat.fail) void deleteLaporanPhotoViaGas(muat.fail.path);
    if (hasil.ok) {
      await db
        .delete(kunjungBantuDraf)
        .where(and(eq(kunjungBantuDraf.sesi, sesiDrafPss(sesi)), eq(kunjungBantuDraf.schoolCode, kod)))
        .catch(() => undefined);
      revalidatePss(kod);
      revalidateTvpss();
    }
    return hasil;
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: MESEJ_PENGHANTARAN_TIDAK_PASTI };
    // Gambar sudah dimuat naik tetapi rekod gagal disimpan — buang supaya tiada fail yatim.
    if (muat.fail) {
      void deleteLaporanPhotoViaGas(muat.fail.path);
      return { ok: false, error: MESEJ_RALAT_UMUM };
    }
    if (gambar.file && e instanceof Error && e.message) {
      return { ok: false, error: `Gagal memuat naik gambar: ${e.message}` };
    }
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/* ============================ Admin: semakan pegawai ============================ */

const semakanSchema = z
  .record(
    z.string().max(16),
    z.object({ status: z.enum(["SAH", "BAIKI"]).nullable(), catatan: z.string().max(1000) }),
  )
  .refine((r) => Object.keys(r).length <= 80);

export type TindakanSemakanPss = "SIMPAN" | "BAIKI" | "SAH" | "BUKA";

export async function adminSemakKunjungBantuPss(raw: {
  schoolCode: string;
  sesi: string;
  tindakan: TindakanSemakanPss;
  semakan: Semakan;
  isu: string;
  ulasanPegawai: string;
  namaPegawai: string;
  jawatanPegawai: string;
  tarikhPenilaian: string;
}): Promise<{ ok: boolean; error?: string }> {
  await requireKandunganAccess();
  const kod = kodSekolah(raw?.schoolCode);
  const sesi = sesiDaripada(raw?.sesi);
  const tindakan = raw?.tindakan;
  const ps = semakanSchema.safeParse(raw?.semakan);
  if (!kod || !sesi || !ps.success || !["SIMPAN", "BAIKI", "SAH", "BUKA"].includes(tindakan)) {
    return { ok: false, error: "Input tidak sah." };
  }
  const isu = String(raw.isu ?? "").trim().slice(0, 4000);
  const ulasanPegawai = String(raw.ulasanPegawai ?? "").trim().slice(0, 4000);
  const namaPegawai = String(raw.namaPegawai ?? "").trim().slice(0, 200);
  const jawatanPegawai = String(raw.jawatanPegawai ?? "").trim().slice(0, 200);
  const tarikh = String(raw.tarikhPenilaian ?? "").trim();
  const tarikhPenilaian = /^\d{4}-\d{2}-\d{2}$/.test(tarikh) ? tarikh : null;

  const semakan: Semakan = {};
  for (const [id, s] of Object.entries(ps.data)) {
    if (ID_ITEM_SEMAK.has(id)) semakan[id] = { status: s.status, catatan: s.catatan.trim() };
  }

  try {
    return await withDbTimeout(
      (async () => {
        const rekod = await getRekodPss(kod, sesi);
        if (!rekod) return { ok: false, error: "Sekolah ini belum menghantar instrumen bagi sesi ini." };
        const now = new Date();

        if (tindakan === "BUKA") {
          await db
            .update(kunjungBantuPss)
            .set({ status: "DIHANTAR", disahkanPada: null, updatedAt: now })
            .where(eq(kunjungBantuPss.id, rekod.id));
          revalidatePss(kod);
          return { ok: true };
        }
        if (rekod.status === "DISAHKAN") {
          return { ok: false, error: "Rekod sudah disahkan. Buka semula dahulu untuk membuat perubahan." };
        }

        const asas = {
          semakan,
          isu,
          ulasanPegawai,
          namaPegawai,
          jawatanPegawai,
          tarikhPenilaian,
          disemakPada: now,
          updatedAt: now,
        };

        if (tindakan === "SIMPAN") {
          await db.update(kunjungBantuPss).set(asas).where(eq(kunjungBantuPss.id, rekod.id));
        } else if (tindakan === "BAIKI") {
          if (itemPerluBaiki(semakan).length === 0 && !ulasanPegawai) {
            return {
              ok: false,
              error: "Tandakan sekurang-kurangnya satu item \"Perlu dibaiki\" atau tulis ulasan pegawai.",
            };
          }
          await db
            .update(kunjungBantuPss)
            .set({ ...asas, status: "PERLU_PEMBETULAN" })
            .where(eq(kunjungBantuPss.id, rekod.id));
        } else {
          if (itemPerluBaiki(semakan).length > 0) {
            return { ok: false, error: "Masih ada item \"Perlu dibaiki\". Tukar kepada Disahkan dahulu." };
          }
          if (!namaPegawai || !jawatanPegawai) {
            return { ok: false, error: "Sila pilih pegawai penilai (nama dan jawatan rasmi)." };
          }
          if (!tarikhPenilaian) return { ok: false, error: "Sila isi tarikh penilaian." };
          // Item yang belum ditanda dianggap disahkan.
          const semuaSah: Semakan = {};
          for (const it of ITEM_SEMAK) {
            semuaSah[it.id] = { status: "SAH", catatan: semakan[it.id]?.catatan ?? "" };
          }
          await db
            .update(kunjungBantuPss)
            .set({ ...asas, semakan: semuaSah, status: "DISAHKAN", disahkanPada: now })
            .where(eq(kunjungBantuPss.id, rekod.id));
        }
        revalidatePss(kod);
        return { ok: true };
      })(),
    );
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: "Pangkalan data perlahan. Sila cuba semula." };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/* ============================ Admin: Tetapan Sesi ============================ */

type HasilSesi = { ok: boolean; error?: string };

function tarikhAtauNull(v: unknown): string | null {
  const t = String(v ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

function semakJulatTarikh(mula: string | null, akhir: string | null): string | null {
  return mula && akhir && akhir < mula ? "Tarikh akhir tidak boleh sebelum tarikh mula." : null;
}

/** Admin: daftar sesi baharu (status Ditutup). Pilihan: terus buka (menutup sesi lain). */
export async function tambahSesiPss(raw: {
  tahun: number | string;
  pusingan: string;
  tarikhMula?: string;
  tarikhAkhir?: string;
  buka?: boolean;
}): Promise<HasilSesi> {
  await requireKandunganAccess();
  const tahun = Number(raw?.tahun);
  const pusingan = String(raw?.pusingan ?? "").toUpperCase();
  if (!Number.isInteger(tahun) || tahun < 2020 || tahun > 2100) return { ok: false, error: "Tahun tidak sah." };
  if (!(PUSINGAN as readonly string[]).includes(pusingan)) return { ok: false, error: "Pusingan tidak sah." };
  const tarikhMula = tarikhAtauNull(raw?.tarikhMula);
  const tarikhAkhir = tarikhAtauNull(raw?.tarikhAkhir);
  const ralatTarikh = semakJulatTarikh(tarikhMula, tarikhAkhir);
  if (ralatTarikh) return { ok: false, error: ralatTarikh };
  const kod = kodSesi(tahun, pusingan as Pusingan);
  try {
    return await withDbTimeout(
      (async () => {
        const now = new Date();
        const ralat = await db.transaction(async (tx) => {
          const [baru] = await tx
            .insert(kunjungBantuPssSesi)
            .values({ kod, tahun, pusingan, status: "DITUTUP", tarikhMula, tarikhAkhir, createdAt: now, updatedAt: now })
            .onConflictDoNothing()
            .returning({ kod: kunjungBantuPssSesi.kod });
          if (!baru) return `${labelSesi(kod)} sudah ada dalam senarai.`;
          if (raw?.buka) {
            await tx
              .update(kunjungBantuPssSesi)
              .set({ status: "DITUTUP", updatedAt: now })
              .where(and(eq(kunjungBantuPssSesi.status, "DIBUKA"), ne(kunjungBantuPssSesi.kod, kod)));
            await tx
              .update(kunjungBantuPssSesi)
              .set({ status: "DIBUKA", updatedAt: now })
              .where(eq(kunjungBantuPssSesi.kod, kod));
          }
          return null;
        });
        if (ralat) return { ok: false, error: ralat };
        revalidatePss();
        return { ok: true };
      })(),
    );
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: "Pangkalan data perlahan. Sila cuba semula." };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/** Admin: buka satu sesi untuk GPM — sesi lain yang sedang dibuka ditutup serentak. */
export async function bukaSesiPss(kodMentah: string): Promise<HasilSesi> {
  await requireKandunganAccess();
  const kod = sesiDaripada(kodMentah);
  if (!kod) return { ok: false, error: "Sesi tidak sah." };
  try {
    return await withDbTimeout(
      (async () => {
        if (!(await getSesiPss(kod))) return { ok: false, error: "Sesi tidak dijumpai." };
        const now = new Date();
        await db.transaction(async (tx) => {
          await tx
            .update(kunjungBantuPssSesi)
            .set({ status: "DITUTUP", updatedAt: now })
            .where(and(eq(kunjungBantuPssSesi.status, "DIBUKA"), ne(kunjungBantuPssSesi.kod, kod)));
          await tx
            .update(kunjungBantuPssSesi)
            .set({ status: "DIBUKA", updatedAt: now })
            .where(eq(kunjungBantuPssSesi.kod, kod));
        });
        revalidatePss();
        return { ok: true };
      })(),
    );
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: "Pangkalan data perlahan. Sila cuba semula." };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/** Admin: tutup sesi — GPM tidak lagi boleh menghantar rekod baharu bagi sesi ini. */
export async function tutupSesiPss(kodMentah: string): Promise<HasilSesi> {
  await requireKandunganAccess();
  const kod = sesiDaripada(kodMentah);
  if (!kod) return { ok: false, error: "Sesi tidak sah." };
  try {
    await withDbTimeout(
      db
        .update(kunjungBantuPssSesi)
        .set({ status: "DITUTUP", updatedAt: new Date() })
        .where(eq(kunjungBantuPssSesi.kod, kod)),
    );
    revalidatePss();
    return { ok: true };
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: "Pangkalan data perlahan. Sila cuba semula." };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/** Admin: ubah tarikh mula/akhir (peringatan sahaja). */
export async function kemaskiniTarikhSesiPss(raw: {
  kod: string;
  tarikhMula?: string;
  tarikhAkhir?: string;
}): Promise<HasilSesi> {
  await requireKandunganAccess();
  const kod = sesiDaripada(raw?.kod);
  if (!kod) return { ok: false, error: "Sesi tidak sah." };
  const tarikhMula = tarikhAtauNull(raw?.tarikhMula);
  const tarikhAkhir = tarikhAtauNull(raw?.tarikhAkhir);
  const ralatTarikh = semakJulatTarikh(tarikhMula, tarikhAkhir);
  if (ralatTarikh) return { ok: false, error: ralatTarikh };
  try {
    await withDbTimeout(
      db
        .update(kunjungBantuPssSesi)
        .set({ tarikhMula, tarikhAkhir, updatedAt: new Date() })
        .where(eq(kunjungBantuPssSesi.kod, kod)),
    );
    revalidatePss();
    return { ok: true };
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: "Pangkalan data perlahan. Sila cuba semula." };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}

/** Admin: padam sesi yang didaftarkan tersilap — hanya jika ditutup dan tiada rekod/draf. */
export async function padamSesiPss(kodMentah: string): Promise<HasilSesi> {
  await requireKandunganAccess();
  const kod = sesiDaripada(kodMentah);
  if (!kod) return { ok: false, error: "Sesi tidak sah." };
  try {
    return await withDbTimeout(
      (async () => {
        const sesi = await getSesiPss(kod);
        if (!sesi) return { ok: true };
        if (sesi.status === "DIBUKA") return { ok: false, error: "Tutup sesi ini dahulu sebelum memadam." };
        if ((await kiraDataSesiPss(kod)) > 0) {
          return { ok: false, error: "Sesi ini sudah ada rekod atau draf sekolah, jadi tidak boleh dipadam." };
        }
        await db.delete(kunjungBantuPssSesi).where(eq(kunjungBantuPssSesi.kod, kod));
        revalidatePss();
        return { ok: true };
      })(),
    );
  } catch (e) {
    if (isRalatTimeoutDb(e)) return { ok: false, error: "Pangkalan data perlahan. Sila cuba semula." };
    return { ok: false, error: MESEJ_RALAT_UMUM };
  }
}
