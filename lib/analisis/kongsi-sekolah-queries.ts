import "server-only";

import { desc, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, LONG_REVALIDATE_S } from "@/lib/cache-tags";
import { db, withDbTimeout } from "@/lib/db";
import {
  analisisDcsSnapshots,
  analisisDelimaSchools,
  analisisDelimaSnapshots,
  analisisEsnSnapshots,
} from "@/lib/schema";
import type { DcsSnapshot } from "./dcs-types";
import type { EsnSnapshot } from "./esn-types";
import { KONGSI_VERSI, kongsiDcs, kongsiDelima, kongsiEsn, type KongsiSekolah } from "./kongsi-sekolah";

/**
 * DELIMa: hanya baris sekolah itu + angka daerah snapshot yang sama (≈1 baris sebulan).
 * DCS/ESN: snapshot terbaharu SAHAJA (satu baris jsonb), sekolah dipilih dalam JS.
 */
async function getKongsiSekolahDb(kod: string): Promise<KongsiSekolah | null> {
  const [delima, dcs, esn] = await withDbTimeout(
    Promise.all([
      db
        .select({
          period: analisisDelimaSnapshots.period,
          tempoh: analisisDelimaSnapshots.tempoh,
          capturedOn: analisisDelimaSnapshots.capturedOn,
          daerahMuridPct: analisisDelimaSnapshots.muridPct,
          guruAktif: analisisDelimaSchools.guruAktif,
          guruJumlah: analisisDelimaSchools.guruJumlah,
          muridAktif: analisisDelimaSchools.muridAktif,
          muridJumlah: analisisDelimaSchools.muridJumlah,
          muridPct: analisisDelimaSchools.muridPct,
        })
        .from(analisisDelimaSchools)
        .innerJoin(analisisDelimaSnapshots, eq(analisisDelimaSnapshots.id, analisisDelimaSchools.snapshotId))
        .where(eq(analisisDelimaSchools.kod, kod))
        .orderBy(desc(analisisDelimaSnapshots.period))
        .limit(24),
      db
        .select({ data: analisisDcsSnapshots.data })
        .from(analisisDcsSnapshots)
        .orderBy(desc(analisisDcsSnapshots.capturedOn))
        .limit(1),
      db
        .select({ data: analisisEsnSnapshots.data })
        .from(analisisEsnSnapshots)
        .orderBy(desc(analisisEsnSnapshots.capturedOn))
        .limit(1),
    ]),
  );
  const out: KongsiSekolah = {
    v: KONGSI_VERSI,
    kod,
    dijana: new Date().toISOString(),
    delima: kongsiDelima(delima),
    dcs: dcs[0] ? kongsiDcs(dcs[0].data as DcsSnapshot, kod) : null,
    esn: esn[0] ? kongsiEsn(esn[0].data as EsnSnapshot, kod) : null,
  };
  return out.delima || out.dcs || out.esn ? out : null;
}

/**
 * Data hanya berubah selepas import DELIMa/DCS/ESN — semua laluan itu membatalkan tag `home`
 * (skrip import → /api/revalidate, penanda DELIMa → revalidateTag). Cache 24 jam sebagai jaring
 * keselamatan, jadi panggilan sistem sekolah tidak menambah egress Supabase.
 */
export const getKongsiSekolah = unstable_cache(getKongsiSekolahDb, ["kongsi:sekolah"], {
  revalidate: LONG_REVALIDATE_S,
  tags: [CACHE_TAGS.home],
});
