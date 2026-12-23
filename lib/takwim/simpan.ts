import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { takwimAktiviti, takwimSesi } from "@/lib/schema";
import type { AktivitiInput } from "./input";
import { dariMasaMy } from "./masa";

/** Tulisan DB takwim (dikongsi server action & skrip import). Memulangkan id sesi yang perlu dihantar ke Sentra. */

type Meta = { userId: number | null; kategori?: "rancangan" | "tambahan" };

export async function ciptaAktiviti(d: AktivitiInput, meta: Meta) {
  return db.transaction(async (tx) => {
    const [a] = await tx
      .insert(takwimAktiviti)
      .values({
        ...medan(d),
        tahun: d.tahun,
        kategori: meta.kategori ?? "tambahan",
        createdByUserId: meta.userId,
      })
      .returning({ id: takwimAktiviti.id });
    const sesi = await tx
      .insert(takwimSesi)
      .values(d.sesi.map((s) => barisSesi(a.id, s)))
      .returning({ id: takwimSesi.id, jenis: takwimSesi.jenis });
    return { id: a.id, sesiIds: sesi.map((s) => s.id), hantar: sesi.filter((s) => s.jenis === "TARIKH").map((s) => s.id) };
  });
}

export async function kemaskiniAktiviti(id: number, d: AktivitiInput): Promise<number[]> {
  return db.transaction(async (tx) => {
    const [lama] = await tx.select().from(takwimAktiviti).where(eq(takwimAktiviti.id, id)).for("update");
    const sesiLama = await tx
      .select()
      .from(takwimSesi)
      .where(and(eq(takwimSesi.aktivitiId, id), eq(takwimSesi.aktif, true)));

    const baharu = medan(d);
    await tx
      .update(takwimAktiviti)
      .set({ ...baharu, updatedAt: new Date() })
      .where(eq(takwimAktiviti.id, id));
    // Medan yang dipapar Sentra berubah → semua sesi dihantar semula.
    const semuaBerubah =
      lama.aktiviti !== baharu.aktiviti ||
      lama.lokasi !== baharu.lokasi ||
      lama.perluPpd !== baharu.perluPpd ||
      lama.skop !== baharu.skop;

    const hantar: number[] = [];
    const kekal = new Set<number>();
    for (const s of d.sesi) {
      const asal = sesiLama.find((x) => x.id === s.id && x.jenis === s.jenis);
      const nilai = barisSesi(id, s);
      if (!asal) {
        const [r] = await tx.insert(takwimSesi).values(nilai).returning({ id: takwimSesi.id });
        if (s.jenis === "TARIKH") hantar.push(r.id);
        continue;
      }
      kekal.add(asal.id);
      const berubah =
        asal.mula.getTime() !== nilai.mula.getTime() ||
        asal.tamat.getTime() !== nilai.tamat.getTime() ||
        asal.catatan !== nilai.catatan;
      const perluHantar =
        s.jenis === "TARIKH" && (berubah || semuaBerubah || asal.sentraStatus !== "SIAP");
      if (!berubah && !perluHantar) continue;
      await tx
        .update(takwimSesi)
        .set({
          mula: nilai.mula,
          tamat: nilai.tamat,
          catatan: nilai.catatan,
          updatedAt: new Date(),
          ...(perluHantar ? { sentraStatus: "MENUNGGU" as const, sentraRalat: null } : {}),
        })
        .where(eq(takwimSesi.id, asal.id));
      if (perluHantar) hantar.push(asal.id);
    }
    hantar.push(...(await matikanSesi(tx, sesiLama.filter((x) => !kekal.has(x.id)))));
    return hantar;
  });
}

export async function padamAktiviti(id: number): Promise<number[]> {
  return db.transaction(async (tx) => {
    const sesi = await tx
      .select()
      .from(takwimSesi)
      .where(and(eq(takwimSesi.aktivitiId, id), eq(takwimSesi.aktif, true)));
    await tx
      .update(takwimAktiviti)
      .set({ aktif: false, updatedAt: new Date() })
      .where(eq(takwimAktiviti.id, id));
    return matikanSesi(tx, sesi);
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function matikanSesi(tx: Tx, sesi: (typeof takwimSesi.$inferSelect)[]): Promise<number[]> {
  const tarikh = sesi.filter((s) => s.jenis === "TARIKH").map((s) => s.id);
  const tempoh = sesi.filter((s) => s.jenis === "TEMPOH").map((s) => s.id);
  if (tempoh.length) {
    await tx.update(takwimSesi).set({ aktif: false, updatedAt: new Date() }).where(inArray(takwimSesi.id, tempoh));
  }
  if (tarikh.length) {
    await tx
      .update(takwimSesi)
      .set({ aktif: false, sentraStatus: "MENUNGGU", sentraRalat: null, updatedAt: new Date() })
      .where(inArray(takwimSesi.id, tarikh));
  }
  return tarikh;
}

function medan(d: AktivitiInput) {
  return {
    fokus: d.fokus,
    peringkat: d.peringkat,
    aktiviti: d.aktiviti,
    sasaran: d.sasaran,
    lokasi: d.lokasi,
    pelaksana: d.pelaksana,
    perluPpd: d.perluPpd,
    skop: d.skop,
  };
}

function barisSesi(aktivitiId: number, s: AktivitiInput["sesi"][number]) {
  const tempoh = s.jenis === "TEMPOH";
  return {
    aktivitiId,
    jenis: s.jenis,
    mula: dariMasaMy(tempoh ? `${s.mula.slice(0, 10)}T00:00` : s.mula),
    tamat: dariMasaMy(tempoh ? `${s.tamat.slice(0, 10)}T23:59` : s.tamat),
    catatan: s.catatan,
    sentraStatus: tempoh ? ("TIADA" as const) : ("MENUNGGU" as const),
    // Milisaat JS (bukan now() mikrosaat) — dibandingkan semula oleh segerakSentra.
    updatedAt: new Date(),
  };
}
