import "server-only";

import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { listSchoolOptions } from "@/lib/direktori/queries";
import { mbBorang, mbItem, mbJawapan, mbJawapanItem } from "@/lib/schema";
import { formatTarikhMs } from "./enums";
import type { DataPentas, VersiPentas } from "./pembentangan";
import { listItem, listJawapanBorang, type BorangRow } from "./queries";

/**
 * Data mod pembentangan satu borang. Query BERURUTAN (kolam serverless ~3 sambungan) — pemanggil
 * membungkus dalam `withDbTimeout`. Senarai sekolah daripada cache direktori.
 */
export async function muatDataPentasMb(borang: BorangRow): Promise<DataPentas> {
  const perkara = await listItem(borang.id);
  const sekolah = await listSchoolOptions();
  const { jawapan, items } = await listJawapanBorang(borang.id);
  return {
    borang: {
      tajuk: borang.tajuk,
      sektor: borang.sektor,
      pegawai: borang.pegawai,
      tarikhTutup: borang.tarikhTutup ? formatTarikhMs(borang.tarikhTutup) : "",
    },
    perkara: perkara.map((p) => ({
      id: p.id,
      para: p.bil,
      mukaSurat: "",
      perkara: p.perkara,
      tindakan: p.tindakan,
      sasaran: p.sasaran,
      sekolahKhusus: p.sekolahKhusus,
      aktif: p.aktif,
      sort: p.sort,
    })),
    sekolah: sekolah.map((s) => ({ code: s.code, name: s.name })),
    maklumBalas: jawapan.map((j) => ({
      id: j.id,
      schoolCode: j.schoolCode,
      namaPengisi: j.namaPengisi,
      jawatanPengisi: j.jawatanPengisi,
      tarikhHantar: j.tarikhHantar.toISOString(),
    })),
    items: items.map((it) => ({
      id: it.id,
      maklumBalasId: it.jawapanId,
      perkaraId: it.itemId,
      status: it.status,
      catatan: it.catatan,
      pautanBukti: it.pautanBukti,
      fotoBukti: it.fotoBukti,
      dipilih: it.dipilih,
    })),
    dimuatPada: new Date().toISOString(),
  };
}

/**
 * Tandatangan ringan (satu query) untuk polling: berubah bila borang/perkara/jawapan/Sorotan berubah.
 * Subquery guna parameter `${id}::uuid` (bukan rujukan lajur luar — Drizzle memaparkan lajur tanpa
 * nama jadual dalam `sql`, lihat catatan `lib/mjkd/pentas-data.ts`).
 */
export async function versiPentasMb(borangId: string): Promise<VersiPentas | null> {
  const id = borangId;
  const [r] = await db
    .select({
      borang: sql<string>`${mbBorang.updatedAt}::text`,
      jawapan: sql<string>`(select count(*) || '/' || coalesce(max(${mbJawapan.updatedAt})::text, '') || '/' || coalesce(max(${mbJawapan.tarikhHantar})::text, '') from ${mbJawapan} where ${mbJawapan.borangId} = ${id}::uuid)`,
      perkara: sql<string>`(select count(*) filter (where ${mbItem.aktif}) || '/' || count(*) || '/' || coalesce(sum(length(${mbItem.perkara})), 0) from ${mbItem} where ${mbItem.borangId} = ${id}::uuid)`,
      // Alias jelas: dua jadual dengan lajur "id" — lajur tanpa nama jadual akan menjadi kabur.
      sorotan: sql<string>`(select coalesce(md5(string_agg(ji.id::text, ',' order by ji.id)), '') from mb_jawapan_item ji join mb_jawapan j on j.id = ji.jawapan_id where j.borang_id = ${id}::uuid and ji.dipilih)`,
    })
    .from(mbBorang)
    .where(eq(mbBorang.id, borangId))
    .limit(1);
  if (!r) return null;
  return { utama: [r.borang, r.jawapan, r.perkara, r.sorotan].join("|") };
}

/**
 * Tetapkan ★ Sorotan satu jawapan item. `borangId` diberi = jawapan mesti milik borang itu
 * (laluan pautan urus). Pulangkan false jika item tidak dijumpai.
 */
export async function tetapkanSorotanMb(itemId: string, dipilih: boolean, borangId?: string): Promise<boolean> {
  const syarat = borangId
    ? sql`${mbJawapanItem.id} = ${itemId}::uuid and ${mbJawapanItem.jawapanId} in (select ${mbJawapan.id} from ${mbJawapan} where ${mbJawapan.borangId} = ${borangId}::uuid)`
    : sql`${mbJawapanItem.id} = ${itemId}::uuid`;
  const rows = await db
    .update(mbJawapanItem)
    .set({ dipilih: Boolean(dipilih) })
    .where(syarat)
    .returning({ id: mbJawapanItem.id });
  return rows.length > 0;
}
