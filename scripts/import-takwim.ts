import "./load-env";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { aktivitiSchema } from "../lib/takwim/input";

/**
 * Import rancangan takwim setahun (JSON) dan segerakkan ke Sentra.
 *   npm run db:import-takwim -- scripts/data/takwim-2027.json --dry-run
 *   npm run db:import-takwim -- scripts/data/takwim-2027.json
 *
 * - Enggan jika tahun itu sudah ada rancangan (elak pendua); guna halaman admin untuk pindaan.
 * - `sentraId` pada sesi = rekod Sentra sedia ada: dipaut sahaja, kandungannya tidak diubah.
 * - `sentraPadam` = rekod Sentra yang diganti dan perlu dipadam.
 * - Perlu SENTRA_SYNC_URL + SENTRA_SYNC_KUNCI. Tanpanya import ditolak kecuali --tanpa-sentra.
 */
const failSchema = z.object({
  tahun: z.number().int(),
  sentraPadam: z.array(z.object({ id: z.number().int().positive(), nota: z.string() })).default([]),
  aktiviti: z.array(z.record(z.unknown())).min(1),
});

async function main() {
  const args = process.argv.slice(2);
  const fail = args.find((a) => !a.startsWith("--"));
  if (!fail) throw new Error("Guna: db:import-takwim -- <fail.json> [--dry-run] [--tanpa-sentra]");
  const data = failSchema.parse(JSON.parse(readFileSync(fail, "utf8")));

  const senarai = data.aktiviti.map((a, i) => {
    const r = aktivitiSchema.safeParse({ ...a, tahun: data.tahun });
    if (!r.success) throw new Error(`Aktiviti ${i + 1}: ${r.error.issues[0]?.message}`);
    const sesi = a.sesi as { sentraId?: number }[];
    return { d: r.data, sentraIds: sesi.map((s) => s.sentraId ?? null) };
  });
  const tarikh = senarai.flatMap((a) => a.d.sesi).filter((s) => s.jenis === "TARIKH").length;
  const pautan = senarai.flatMap((a) => a.sentraIds).filter(Boolean).length;
  console.log(
    `${data.tahun}: ${senarai.length} aktiviti · ${tarikh} tarikh ke Sentra (${pautan} dipaut) · ` +
      `${senarai.filter((a) => a.d.perluPpd).length} perlu Tuan PPD · ${data.sentraPadam.length} rekod Sentra dipadam`,
  );
  if (args.includes("--dry-run")) return console.log("--dry-run: tiada perubahan.");

  const { and, eq } = await import("drizzle-orm");
  const { db } = await import("../lib/db");
  const { takwimAktiviti, takwimSesi } = await import("../lib/schema");
  const { ciptaAktiviti } = await import("../lib/takwim/simpan");
  const { hantarSentra, segerakSentra, sentraDikonfigurasi } = await import("../lib/takwim/sentra");

  const keSentra = !args.includes("--tanpa-sentra");
  if (keSentra && !sentraDikonfigurasi()) {
    throw new Error("SENTRA_SYNC_URL / SENTRA_SYNC_KUNCI belum ditetapkan (atau guna --tanpa-sentra).");
  }
  const [ada] = await db
    .select({ id: takwimAktiviti.id })
    .from(takwimAktiviti)
    .where(
      and(
        eq(takwimAktiviti.tahun, data.tahun),
        eq(takwimAktiviti.kategori, "rancangan"),
        eq(takwimAktiviti.aktif, true),
      ),
    )
    .limit(1);
  if (ada) throw new Error(`Rancangan ${data.tahun} sudah diimport. Pinda di /admin/takwim.`);

  if (keSentra) {
    // Semak sambungan + kunci sebelum menulis apa-apa (rujukan yang tidak wujud = tiada kesan).
    const uji = await hantarSentra({ tindakan: "padam", rujukan: "nexa:0" });
    if (!uji.ok) throw new Error(`Sentra belum sedia: ${uji.error} Tiada data disimpan.`);
  }

  const pautkan: { sesiId: number; sentraId: number }[] = [];
  for (const { d, sentraIds } of senarai) {
    const { sesiIds } = await ciptaAktiviti(d, { userId: null, kategori: "rancangan" });
    sentraIds.forEach((sentraId, i) => sentraId && pautkan.push({ sesiId: sesiIds[i], sentraId }));
  }
  // Simpan id Sentra dahulu: jika pautan gagal, hantaran semula mengambil alih rekod itu, bukan mencipta pendua.
  for (const { sesiId, sentraId } of pautkan) {
    await db.update(takwimSesi).set({ sentraId }).where(eq(takwimSesi.id, sesiId));
  }
  console.log(`Disimpan dalam NEXa: ${senarai.length} aktiviti.`);
  if (!keSentra) return;

  for (const { sesiId, sentraId } of pautkan) {
    const j = await hantarSentra({ tindakan: "pautan", rujukan: `nexa:${sesiId}`, sentraId });
    await db
      .update(takwimSesi)
      .set(j.ok ? { sentraStatus: "SIAP", sentraId } : { sentraStatus: "GAGAL", sentraRalat: j.error })
      .where(eq(takwimSesi.id, sesiId));
    console.log(`Pautan Sentra #${sentraId}: ${j.ok ? "OK" : j.error}`);
  }
  for (const { id, nota } of data.sentraPadam) {
    const j = await hantarSentra({ tindakan: "padam", sentraId: id });
    console.log(`Padam Sentra #${id} (${nota}): ${j.ok ? "OK" : j.error}`);
  }
  const r = await segerakSentra(undefined, 10 * 60_000);
  console.log(`Sentra: ${r.dihantar} dihantar, ${r.gagal.length} gagal, ${r.tertunggak} tertunggak.`);
  r.gagal.forEach((g) => console.log(`  GAGAL ${g}`));
  if (r.tiadaAkaunPpd) console.log("  Amaran: akaun Pegawai PPD belum ditetapkan di Sentra.");
  r.tindihPpd.forEach((t) => console.log(`  Bertindih dengan program Tuan PPD: ${t}`));
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
