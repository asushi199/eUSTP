import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import type { UserPeranan } from "@/lib/roles";
import { takwimAktiviti, takwimSesi } from "@/lib/schema";
import { keMasaMy } from "./masa";
import { bolehUrusTakwim, type AktivitiTakwim, type KodFokus, type Peringkat } from "./takwim";

export async function listTahunTakwim(): Promise<number[]> {
  const rows = await db
    .selectDistinct({ tahun: takwimAktiviti.tahun })
    .from(takwimAktiviti)
    .where(eq(takwimAktiviti.aktif, true));
  return rows.map((r) => r.tahun).sort((a, b) => a - b);
}

/** Semua aktiviti setahun (± 60 baris) — penapis, carian & bulan dikira dalam pelayar. */
export async function listTakwim(
  tahun: number,
  user: { id: number; peranan: UserPeranan },
): Promise<AktivitiTakwim[]> {
  const rows = await db
    .select({ a: takwimAktiviti, s: takwimSesi })
    .from(takwimAktiviti)
    .innerJoin(takwimSesi, and(eq(takwimSesi.aktivitiId, takwimAktiviti.id), eq(takwimSesi.aktif, true)))
    .where(and(eq(takwimAktiviti.tahun, tahun), eq(takwimAktiviti.aktif, true)))
    .orderBy(asc(takwimAktiviti.id), asc(takwimSesi.mula), asc(takwimSesi.id));

  const out = new Map<number, AktivitiTakwim>();
  for (const { a, s } of rows) {
    let item = out.get(a.id);
    if (!item) {
      item = {
        id: a.id,
        fokus: a.fokus as KodFokus,
        peringkat: a.peringkat as Peringkat,
        aktiviti: a.aktiviti,
        sasaran: a.sasaran,
        lokasi: a.lokasi,
        pelaksana: a.pelaksana,
        perluPpd: a.perluPpd,
        skop: a.skop,
        kategori: a.kategori,
        bolehUrus: bolehUrusTakwim(user, a.createdByUserId),
        sesi: [],
      };
      out.set(a.id, item);
    }
    item.sesi.push({
      id: s.id,
      jenis: s.jenis,
      mula: keMasaMy(s.mula),
      tamat: keMasaMy(s.tamat),
      catatan: s.catatan,
      sentraStatus: s.sentraStatus,
      sentraRalat: s.sentraRalat,
    });
  }
  return [...out.values()];
}

/** Bilangan sesi (termasuk pemadaman) yang belum sampai ke Sentra. */
export async function kiraTertunggakSentra(): Promise<number> {
  const [r] = await db
    .select({ n: count() })
    .from(takwimSesi)
    .where(inArray(takwimSesi.sentraStatus, ["MENUNGGU", "GAGAL"]));
  return r?.n ?? 0;
}
