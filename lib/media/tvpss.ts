import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, LONG_REVALIDATE_S } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { senaraiPautanTvpss, susunSesiTerkini } from "@/lib/kunjung-bantu-pss/instrumen";
import { contactRoles, kunjungBantuPss, schools } from "@/lib/schema";

export type BarisTvpss = {
  schoolCode: string;
  schoolName: string;
  zone: string;
  /** "" jika sekolah tiada Kelab TVPSS. */
  pasukan: string;
  guru: string;
  /** Pautan media sosial yang sah (http/https) sahaja. */
  pautan: { label: string; url: string }[];
};

const medan = (kunci: string) =>
  sql<string>`coalesce(${kunjungBantuPss.jawapan} ->> ${sql.raw(`'${kunci}'`)}, '')`;

/**
 * Senarai TVPSS awam: hantaran Kunjung Bantu PSS TERKINI setiap sekolah (dengan atau tanpa Kelab
 * TVPSS), asalkan ada nama TVPSS, penyelaras atau pautan.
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
        linkFb: medan("linkFb"),
        linkYt: medan("linkYt"),
        linkTt: medan("linkTt"),
        linkTvpss: medan("linkTvpss"),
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
      .sort((a, b) => a.schoolCode.localeCompare(b.schoolCode))
      .map((r) => ({
        schoolCode: r.schoolCode,
        schoolName: r.schoolName,
        zone: r.zone,
        pasukan: r.pasukan,
        guru: r.guruDirektori || r.guruBorang,
        pautan: senaraiPautanTvpss(r),
      }))
      .filter((r) => r.pasukan || r.guru || r.pautan.length > 0);
  },
  ["media:tvpss:v3"],
  { revalidate: LONG_REVALIDATE_S, tags: [CACHE_TAGS.tvpss, CACHE_TAGS.direktori] },
);
