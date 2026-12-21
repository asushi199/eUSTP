"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/rbac";
import { tamatkanSesi } from "@/lib/sesi/sesi";

export type HasilSesi = { ok: boolean; error?: string; bil?: number };

const GAGAL: HasilSesi = { ok: false, error: "Gagal melog keluar peranti. Sila cuba semula." };

/** Log keluar satu peranti: milik sendiri, atau mana-mana staf jika Admin. */
export async function logKeluarPeranti(id: string): Promise<HasilSesi> {
  const user = await requireUser();
  if (typeof id !== "string") return { ok: false, error: "Input tidak sah." };
  if (id === user.sesiId) return { ok: false, error: "Guna Log Keluar untuk peranti ini." };
  try {
    const bil = await tamatkanSesi(
      user.peranan === "Admin" ? { id } : { id, userId: Number(user.id) },
      "DITAMATKAN",
    );
    revalidatePath("/admin/sesi");
    return { ok: true, bil };
  } catch (e) {
    console.error("[sesi]", e);
    return GAGAL;
  }
}

/** Log keluar semua peranti saya kecuali yang sedang digunakan. */
export async function logKeluarPerantiLain(): Promise<HasilSesi> {
  const user = await requireUser();
  try {
    const bil = await tamatkanSesi({ userId: Number(user.id), kecuali: user.sesiId }, "DITAMATKAN");
    revalidatePath("/admin/sesi");
    return { ok: true, bil };
  } catch (e) {
    console.error("[sesi]", e);
    return GAGAL;
  }
}

/** Admin: log keluar semua peranti seorang staf (peranti Admin yang sedang digunakan dikekalkan). */
export async function logKeluarSemuaPerantiStaf(userId: number): Promise<HasilSesi> {
  const admin = await requireAdmin();
  if (!Number.isInteger(userId) || userId <= 0) return { ok: false, error: "Input tidak sah." };
  try {
    const bil = await tamatkanSesi({ userId, kecuali: admin.sesiId }, "DITAMATKAN");
    revalidatePath("/admin/sesi");
    return { ok: true, bil };
  } catch (e) {
    console.error("[sesi]", e);
    return GAGAL;
  }
}
