import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { takwimAktiviti, takwimSesi } from "@/lib/schema";
import { tajukSentra } from "./takwim";

/**
 * Penyegerakan sehala NEXa → Sentra (POST {SENTRA_SYNC_URL}/api/nexa/takwim).
 * `takwim_sesi.sentra_status` ialah peti keluar: MENUNGGU/GAGAL dihantar semula sehingga SIAP.
 * Idempoten — Sentra memadankan `rujukan` = "nexa:<id sesi>".
 */

export type HasilSegerak = {
  dihantar: number;
  gagal: string[];
  tertunggak: number;
  slotBilik: number;
  tiadaAkaunPpd: boolean;
  tindihPpd: string[];
};

type JawapanSentra =
  | { ok: true; id: number | null; roomSlotsBooked: number; ppdNoUser: boolean; ppdConflicts: string[] }
  | { ok: false; error: string; putus?: boolean };

export function sentraDikonfigurasi(): boolean {
  return Boolean(process.env.SENTRA_SYNC_URL?.trim() && process.env.SENTRA_SYNC_KUNCI?.trim());
}

export async function hantarSentra(badan: Record<string, unknown>): Promise<JawapanSentra> {
  const asas = process.env.SENTRA_SYNC_URL!.trim().replace(/\/$/, "");
  try {
    const res = await fetch(`${asas}/api/nexa/takwim`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${process.env.SENTRA_SYNC_KUNCI!.trim()}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(badan),
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const j = (await res.json().catch(() => null)) as JawapanSentra | null;
    if (j && (j.ok === false || res.ok)) return j;
    return { ok: false, error: `Sentra menjawab HTTP ${res.status}.` };
  } catch {
    return { ok: false, error: "Sentra tidak dapat dihubungi.", putus: true };
  }
}

/** Hantar sesi tertunggak (semua, atau `ids` sahaja). Pemadaman dahulu supaya slot bilik dilepaskan. */
export async function segerakSentra(ids?: number[], hadMs = 40_000): Promise<HasilSegerak> {
  const hasil: HasilSegerak = {
    dihantar: 0,
    gagal: [],
    tertunggak: 0,
    slotBilik: 0,
    tiadaAkaunPpd: false,
    tindihPpd: [],
  };
  if (ids && ids.length === 0) return hasil;

  const baris = await db
    .select({ sesi: takwimSesi, a: takwimAktiviti })
    .from(takwimSesi)
    .innerJoin(takwimAktiviti, eq(takwimAktiviti.id, takwimSesi.aktivitiId))
    .where(
      and(
        inArray(takwimSesi.sentraStatus, ["MENUNGGU", "GAGAL"]),
        ids ? inArray(takwimSesi.id, ids) : undefined,
      ),
    )
    .orderBy(asc(takwimSesi.aktif), asc(takwimSesi.id));

  if (!sentraDikonfigurasi()) return { ...hasil, tertunggak: baris.length };

  const tamat = Date.now() + hadMs;
  for (const [i, { sesi, a }] of baris.entries()) {
    if (Date.now() > tamat) {
      hasil.tertunggak = baris.length - i;
      break;
    }
    const rujukan = `nexa:${sesi.id}`;
    const urusan = tajukSentra(a.aktiviti, sesi.catatan);
    const j = await hantarSentra(
      sesi.aktif && sesi.jenis === "TARIKH"
        ? {
            tindakan: "simpan",
            rujukan,
            sentraId: sesi.sentraId,
            urusan,
            lokasi: a.lokasi,
            pergi: sesi.mula.toISOString(),
            kembali: sesi.tamat.toISOString(),
            perluPpd: a.perluPpd,
            skop: a.skop,
          }
        : { tindakan: "padam", rujukan },
    );
    // Hanya tandakan jika sesi tidak disunting semula semasa menghantar.
    await db
      .update(takwimSesi)
      .set(
        j.ok
          ? { sentraStatus: "SIAP", sentraId: j.id, sentraRalat: null }
          : { sentraStatus: "GAGAL", sentraRalat: j.error.slice(0, 500) },
      )
      .where(and(eq(takwimSesi.id, sesi.id), eq(takwimSesi.updatedAt, sesi.updatedAt)));
    if (!j.ok) {
      hasil.gagal.push(`${urusan}: ${j.error}`);
      if (j.putus) {
        // Sentra tidak menjawab — jangan tunggu had masa bagi setiap baki sesi.
        hasil.tertunggak = baris.length - i - 1;
        break;
      }
      continue;
    }
    hasil.dihantar += 1;
    hasil.slotBilik += j.roomSlotsBooked;
    hasil.tiadaAkaunPpd ||= j.ppdNoUser;
    hasil.tindihPpd.push(...j.ppdConflicts);
  }
  return hasil;
}
