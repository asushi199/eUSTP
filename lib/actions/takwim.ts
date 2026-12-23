"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/rbac";
import { takwimAktiviti } from "@/lib/schema";
import { aktivitiSchema } from "@/lib/takwim/input";
import { segerakSentra, type HasilSegerak } from "@/lib/takwim/sentra";
import { ciptaAktiviti, kemaskiniAktiviti, padamAktiviti } from "@/lib/takwim/simpan";
import { bolehUrusTakwim, skopAkhir } from "@/lib/takwim/takwim";

export type HasilTakwim = { ok: true; segerak: HasilSegerak } | { ok: false; error: string };

const RALAT_DB = "Gagal menyimpan. Sila muat semula halaman dan semak sebelum mencuba lagi.";
const HANYA_ADMIN_SKOP = "Hanya Pentadbir boleh menukar tetapan Seluruh PPD.";

async function selesai(hantar: number[]): Promise<HasilTakwim> {
  try {
    return { ok: true, segerak: await segerakSentra(hantar) };
  } catch {
    // Data NEXa sudah disimpan; sesi kekal MENUNGGU untuk dihantar semula.
    return {
      ok: true,
      segerak: { dihantar: 0, gagal: [], tertunggak: hantar.length, slotBilik: 0, tiadaAkaunPpd: false, tindihPpd: [] },
    };
  } finally {
    revalidatePath("/admin/takwim");
  }
}

async function cari(id: number) {
  const [row] = await db
    .select({
      tahun: takwimAktiviti.tahun,
      skop: takwimAktiviti.skop,
      createdByUserId: takwimAktiviti.createdByUserId,
    })
    .from(takwimAktiviti)
    .where(and(eq(takwimAktiviti.id, id), eq(takwimAktiviti.aktif, true)));
  return row;
}

export async function simpanTakwim(input: unknown): Promise<HasilTakwim> {
  const sesiUser = await requireUser();
  const user = { id: Number(sesiUser.id), peranan: sesiUser.peranan };
  const parsed = aktivitiSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak sah" };
  const d = parsed.data;

  let hantar: number[];
  try {
    if (d.id == null) {
      if (!skopAkhir(user.peranan, d.skop)) return { ok: false, error: HANYA_ADMIN_SKOP };
      hantar = (await ciptaAktiviti(d, { userId: user.id })).hantar;
    } else {
      const row = await cari(d.id);
      if (!row) return { ok: false, error: "Aktiviti tidak dijumpai." };
      if (!bolehUrusTakwim(user, row.createdByUserId)) {
        return { ok: false, error: "Anda tiada kebenaran mengubah aktiviti ini." };
      }
      if (row.tahun !== d.tahun) return { ok: false, error: "Tahun aktiviti tidak boleh ditukar." };
      if (!skopAkhir(user.peranan, d.skop, row.skop)) return { ok: false, error: HANYA_ADMIN_SKOP };
      hantar = await kemaskiniAktiviti(d.id, d);
    }
  } catch (e) {
    console.error("[takwim] simpan", e);
    return { ok: false, error: RALAT_DB };
  }
  return selesai(hantar);
}

export async function padamTakwim(id: number): Promise<HasilTakwim> {
  const sesiUser = await requireUser();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "ID tidak sah." };
  let hantar: number[];
  try {
    const row = await cari(id);
    if (!row) return { ok: false, error: "Aktiviti tidak dijumpai." };
    if (!bolehUrusTakwim({ id: Number(sesiUser.id), peranan: sesiUser.peranan }, row.createdByUserId)) {
      return { ok: false, error: "Anda tiada kebenaran memadam aktiviti ini." };
    }
    hantar = await padamAktiviti(id);
  } catch (e) {
    console.error("[takwim] padam", e);
    return { ok: false, error: RALAT_DB };
  }
  return selesai(hantar);
}

/** Hantar semula semua sesi yang belum sampai ke Sentra. */
export async function hantarSemulaSentra(): Promise<HasilTakwim> {
  await requireUser();
  try {
    return { ok: true, segerak: await segerakSentra() };
  } catch (e) {
    console.error("[takwim] segerak", e);
    return { ok: false, error: "Penyegerakan gagal. Sila cuba semula." };
  } finally {
    revalidatePath("/admin/takwim");
  }
}
