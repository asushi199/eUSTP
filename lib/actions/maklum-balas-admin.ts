"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, withDbTimeout } from "@/lib/db";
import { mbBorang } from "@/lib/schema";
import { requireKandunganAccess } from "@/lib/rbac";
import { isSektorPpd } from "@/lib/direktori-ppd/sektor";
import {
  HAD_ITEM_LALAI,
  HAD_ITEM_MAKS,
  HARI_BUKA_MAKS,
  hariIniKl,
  isTarikhIso,
  tambahHari,
} from "@/lib/maklum-balas/enums";
import { getBorangById, tagBorangMb } from "@/lib/maklum-balas/queries";
import type { DataPentas, VersiPentas } from "@/lib/maklum-balas/pembentangan";
import { muatDataPentasMb, tetapkanSorotanMb, versiPentasMb } from "@/lib/maklum-balas/pentas-data";
import { janaKodAwam, janaTokenUrus } from "@/lib/maklum-balas/token";
import { isRalatTimeoutDb, MESEJ_DB_PERLAHAN } from "@/lib/maklum-balas/ralat";

export type AdminMbResult = {
  ok: boolean;
  error?: string;
  id?: string;
  /** Token urus — dipulangkan SEKALI sahaja (cipta / jana semula). */
  token?: string;
  kodAwam?: string;
};

const hadSchema = z.object({
  sektor: z.string().trim().min(2, "Sila pilih sektor.").max(120, "Nama sektor terlalu panjang."),
  pegawai: z.string().trim().min(2, "Sila isi nama pegawai.").max(120, "Nama pegawai terlalu panjang."),
  tujuan: z.string().trim().max(500, "Tujuan terlalu panjang (maks 500)."),
  hadItem: z.coerce
    .number()
    .int("Had perkara mesti nombor bulat.")
    .min(1, "Had perkara sekurang-kurangnya 1.")
    .max(HAD_ITEM_MAKS, `Had perkara maksimum ${HAD_ITEM_MAKS}.`),
  tarikhTutupMaks: z.string().trim(),
  bolehGambar: z.boolean(),
});

/** `sektorSediaAda` = sektor semasa borang (kemas kini) — nama lama di luar senarai tetap masih diterima. */
function bacaHad(formData: FormData, sektorSediaAda?: string) {
  const parsed = hadSchema.safeParse({
    sektor: formData.get("sektor") ?? "",
    pegawai: formData.get("pegawai") ?? "",
    tujuan: formData.get("tujuan") ?? "",
    hadItem: formData.get("hadItem") || HAD_ITEM_LALAI,
    tarikhTutupMaks: formData.get("tarikhTutupMaks") ?? "",
    bolehGambar: formData.get("bolehGambar") === "yes",
  });
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Input tidak sah." };
  }
  if (!isSektorPpd(parsed.data.sektor) && parsed.data.sektor !== sektorSediaAda) {
    return { ok: false as const, error: "Sila pilih sektor daripada senarai." };
  }
  const t = parsed.data.tarikhTutupMaks;
  const hari = hariIniKl();
  if (!isTarikhIso(t)) return { ok: false as const, error: "Tarikh tutup maksimum tidak sah." };
  if (t < hari) return { ok: false as const, error: "Tarikh tutup maksimum tidak boleh pada masa lalu." };
  if (t > tambahHari(hari, HARI_BUKA_MAKS)) {
    return { ok: false as const, error: `Tarikh tutup maksimum tidak boleh melebihi ${HARI_BUKA_MAKS} hari dari hari ini.` };
  }
  return { ok: true as const, data: parsed.data };
}

function segarkan(kodAwam?: string, id?: string) {
  if (kodAwam) revalidateTag(tagBorangMb(kodAwam));
  revalidatePath("/admin/maklum-balas");
  if (id) revalidatePath(`/admin/maklum-balas/${id}`);
}

/** Cipta borang baharu untuk satu sektor + jana pautan urus (token dipapar sekali). */
export async function adminCiptaBorangMb(formData: FormData): Promise<AdminMbResult> {
  const user = await requireKandunganAccess();
  const had = bacaHad(formData);
  if (!had.ok) return { ok: false, error: had.error };

  try {
    for (let cuba = 0; cuba < 5; cuba += 1) {
      const { token, hash } = janaTokenUrus();
      const kodAwam = janaKodAwam();
      const [row] = await withDbTimeout(
        db
          .insert(mbBorang)
          .values({
            ...had.data,
            kodAwam,
            tokenUrusHash: hash,
            dibuatOleh: user.email ?? "",
          })
          .onConflictDoNothing()
          .returning({ id: mbBorang.id }),
      );
      if (row) {
        segarkan(kodAwam);
        return { ok: true, id: row.id, token, kodAwam };
      }
    }
    return { ok: false, error: "Gagal menjana kod unik. Sila cuba semula." };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal mencipta borang." };
  }
}

/** Kemas kini maklumat & had borang. Tarikh tutup sektor dipendekkan jika melebihi had baharu. */
export async function adminKemaskiniBorangMb(id: string, formData: FormData): Promise<AdminMbResult> {
  await requireKandunganAccess();
  try {
    const borang = await withDbTimeout(getBorangById(id));
    if (!borang) return { ok: false, error: "Borang tidak dijumpai." };
    const had = bacaHad(formData, borang.sektor);
    if (!had.ok) return { ok: false, error: had.error };
    const tarikhTutup =
      borang.tarikhTutup && borang.tarikhTutup > had.data.tarikhTutupMaks
        ? had.data.tarikhTutupMaks
        : borang.tarikhTutup;
    await withDbTimeout(
      db
        .update(mbBorang)
        .set({ ...had.data, tarikhTutup, updatedAt: new Date() })
        .where(eq(mbBorang.id, borang.id)),
    );
    segarkan(borang.kodAwam, borang.id);
    return { ok: true, id: borang.id };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal menyimpan." };
  }
}

/** Gantung (borang ditutup kepada sekolah + pautan urus baca sahaja) atau aktifkan semula. */
export async function adminGantungBorangMb(id: string, gantung: boolean): Promise<AdminMbResult> {
  await requireKandunganAccess();
  try {
    const borang = await withDbTimeout(getBorangById(id));
    if (!borang) return { ok: false, error: "Borang tidak dijumpai." };
    await withDbTimeout(
      db
        .update(mbBorang)
        .set({ digantung: Boolean(gantung), updatedAt: new Date() })
        .where(eq(mbBorang.id, borang.id)),
    );
    segarkan(borang.kodAwam, borang.id);
    return { ok: true, id: borang.id };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal mengemas kini." };
  }
}

/** Jana semula pautan urus — pautan lama serta-merta tidak sah. Token dipapar sekali. */
export async function adminJanaSemulaPautanMb(id: string): Promise<AdminMbResult> {
  await requireKandunganAccess();
  try {
    const borang = await withDbTimeout(getBorangById(id));
    if (!borang) return { ok: false, error: "Borang tidak dijumpai." };
    const { token, hash } = janaTokenUrus();
    await withDbTimeout(
      db
        .update(mbBorang)
        .set({ tokenUrusHash: hash, updatedAt: new Date() })
        .where(eq(mbBorang.id, borang.id)),
    );
    segarkan(borang.kodAwam, borang.id);
    return { ok: true, id: borang.id, token, kodAwam: borang.kodAwam };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal menjana pautan." };
  }
}

/** Padam borang + semua perkara, jawapan & draf. Perlu taip kod awam untuk mengesahkan. */
export async function adminPadamBorangMb(id: string, sahKod: string): Promise<AdminMbResult> {
  await requireKandunganAccess();
  try {
    const borang = await withDbTimeout(getBorangById(id));
    if (!borang) return { ok: false, error: "Borang tidak dijumpai." };
    if (String(sahKod ?? "").trim().toUpperCase() !== borang.kodAwam) {
      return { ok: false, error: `Taip kod borang (${borang.kodAwam}) untuk mengesahkan.` };
    }
    await withDbTimeout(db.delete(mbBorang).where(eq(mbBorang.id, borang.id)));
    segarkan(borang.kodAwam);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal memadam borang." };
  }
}

/* ============================ Mod pembentangan (USTP) ============================ */

type HasilPentas<T> = ({ ok: true } & T) | { ok: false; error: string };

export async function adminDataPentasMb(id: string): Promise<HasilPentas<{ data: DataPentas }>> {
  await requireKandunganAccess();
  try {
    return await withDbTimeout(
      (async () => {
        const borang = await getBorangById(id);
        if (!borang) return { ok: false as const, error: "Borang tidak dijumpai." };
        return { ok: true as const, data: await muatDataPentasMb(borang) };
      })(),
      12_000,
    );
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal memuat data." };
  }
}

export async function adminVersiPentasMb(id: string): Promise<HasilPentas<{ versi: VersiPentas }>> {
  await requireKandunganAccess();
  if (!/^[0-9a-f-]{36}$/i.test(String(id ?? ""))) return { ok: false, error: "Borang tidak dijumpai." };
  try {
    const versi = await withDbTimeout(versiPentasMb(id));
    return versi ? { ok: true, versi } : { ok: false, error: "Borang tidak dijumpai." };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal menyemak data." };
  }
}

export async function adminSorotanMb(itemId: string, dipilih: boolean): Promise<AdminMbResult> {
  await requireKandunganAccess();
  if (!/^[0-9a-f-]{36}$/i.test(String(itemId ?? ""))) return { ok: false, error: "Jawapan tidak dijumpai." };
  try {
    const ada = await withDbTimeout(tetapkanSorotanMb(itemId, dipilih));
    return ada ? { ok: true } : { ok: false, error: "Jawapan tidak dijumpai." };
  } catch (e) {
    return { ok: false, error: isRalatTimeoutDb(e) ? MESEJ_DB_PERLAHAN : "Gagal mengemas kini sorotan." };
  }
}
