import "server-only";

import { eq } from "drizzle-orm";
import type { db } from "@/lib/db";
import { contactRoles, contactVersions, schools } from "@/lib/schema";
import { displayMobile, normalizeMalaysianMobile, toTitleCaseName } from "./config";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const SUMBER_KUNJUNG_BANTU_PSS = "kunjung-bantu-pss";

/**
 * Salin guru TV PSS daripada borang Kunjung Bantu PSS ke Direktori Sekolah (jawatan GP TVPSS).
 * Direktori berversi: versi baharu dicipta dengan semua jawatan lain disalin tanpa perubahan,
 * supaya sejarah kekal dan admin boleh memulihkan versi lama. Tiada perubahan = tiada versi baharu.
 *
 * Pemanggil MESTI `revalidateTag(DIREKTORI_CACHE_TAG)` selepas transaksi selesai.
 */
export async function simpanGpTvpss(
  tx: Tx,
  input: { schoolCode: string; nama: string; telefon: string; penghantar: string },
): Promise<void> {
  const teacherName = toTitleCaseName(input.nama);
  const phoneNormalized = normalizeMalaysianMobile(input.telefon);
  if (!teacherName) return;

  // Kunci baris sekolah supaya kemas kini Direktori serentak tidak hilang.
  const [school] = await tx
    .select({
      code: schools.code,
      name: schools.name,
      zone: schools.zone,
      currentVersionId: schools.currentVersionId,
    })
    .from(schools)
    .where(eq(schools.code, input.schoolCode))
    .for("update");
  if (!school) return;

  const semasa = school.currentVersionId
    ? await tx.select().from(contactRoles).where(eq(contactRoles.versionId, school.currentVersionId))
    : [];
  const lama = semasa.find((r) => r.role === "TVPSS");
  if (lama && lama.teacherName === teacherName && lama.phoneNormalized === phoneNormalized) return;

  const [version] = await tx
    .insert(contactVersions)
    .values({
      schoolCode: school.code,
      schoolName: school.name,
      zone: school.zone,
      submitterName: input.penghantar.slice(0, 200) || null,
      source: SUMBER_KUNJUNG_BANTU_PSS,
    })
    .returning({ id: contactVersions.id });

  await tx.insert(contactRoles).values([
    ...semasa.filter((r) => r.role !== "TVPSS").map((r) => ({ ...r, versionId: version.id })),
    {
      versionId: version.id,
      role: "TVPSS" as const,
      teacherName,
      phone: displayMobile(phoneNormalized),
      phoneNormalized,
    },
  ]);

  await tx
    .update(schools)
    .set({ currentVersionId: version.id, updatedAt: new Date() })
    .where(eq(schools.code, school.code));
}
