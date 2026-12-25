import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, LONG_REVALIDATE_S } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { isPautan, susunSesiTerkini } from "@/lib/kunjung-bantu-pss/instrumen";
import { contactRoles, kunjungBantuPss, schools } from "@/lib/schema";

export type BarisTvpss = {
  schoolCode: string;
  schoolName: string;
  zone: string;
  pasukan: string;
  guru: string;
  /** Pautan saluran yang sah (http/https), atau "". */
  pautan: string;
};

const medan = (kunci: string) =>
  sql<string>`coalesce(${kunjungBantuPss.jawapan} ->> ${sql.raw(`'${kunci}'`)}, '')`;

/**
 * Senarai TVPSS awam: sekolah yang hantaran Kunjung Bantu PSS TERKININYA ada nama pasukan. Sekolah
 * yang kini menjawab "Tidak" bagi Kelab TVPSS tidak disenaraikan walaupun pusingan lalu ada.
 * Nama guru diambil daripada Direktori semasa (GP TVPSS); telefon sengaja TIDAK diambil.
 * Dicache — dibatalkan apabila sekolah menghantar (tag tvpss) atau Direktori berubah.
 */
export const listTvpss = unstable_cache(
  async (): Promise<BarisTvpss[]> => {
    const rows = await db
      .select({
        sesi: kunjungBantuPss.sesi,
        schoolCode: schools.code,
        schoolName: schools.name,
        zone: schools.zone,
        pasukan: medan("pasukanTvpss"),
        guruBorang: medan("guruTvpss"),
        pautan: medan("linkTvpss"),
        guruDirektori: contactRoles.teacherName,
      })
      .from(kunjungBantuPss)
      .innerJoin(schools, eq(schools.code, kunjungBantuPss.schoolCode))
      .leftJoin(
        contactRoles,
        and(eq(contactRoles.versionId, schools.currentVersionId), eq(contactRoles.role, "TVPSS")),
      );

    const terkini = new Map<string, (typeof rows)[number]>();
    for (const r of rows.sort((a, b) => susunSesiTerkini(a.sesi, b.sesi))) {
      if (!terkini.has(r.schoolCode)) terkini.set(r.schoolCode, r);
    }
    return [...terkini.values()]
      .filter((r) => r.pasukan)
      .sort((a, b) => a.schoolCode.localeCompare(b.schoolCode))
      .map((r) => ({
        schoolCode: r.schoolCode,
        schoolName: r.schoolName,
        zone: r.zone,
        pasukan: r.pasukan,
        guru: r.guruDirektori || r.guruBorang,
        pautan: isPautan(r.pautan) ? r.pautan.trim() : "",
      }));
  },
  ["media:tvpss:v2"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.tvpss, CACHE_TAGS.direktori] },
);
