import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { DcsSnapshot } from "../../lib/analisis/dcs-types";
import type { EsnSnapshot } from "../../lib/analisis/esn-types";
import {
  isKodSekolah,
  kongsiDcs,
  kongsiDelima,
  kongsiEsn,
  tarikhDariTempoh,
  type DelimaBaris,
} from "../../lib/analisis/kongsi-sekolah";

const baca = <T>(f: string): T => JSON.parse(readFileSync(new URL(`../../scripts/data/${f}`, import.meta.url), "utf8")) as T;

test("isKodSekolah: 3 huruf + 4 digit sahaja", () => {
  assert.equal(isKodSekolah("ABC1053"), true);
  assert.equal(isKodSekolah("abc1053"), false);
  assert.equal(isKodSekolah("ABC105"), false);
  assert.equal(isKodSekolah("ABC1053;--"), false);
});

test("tarikhDariTempoh: hujung tempoh", () => {
  assert.equal(tarikhDariTempoh("1 Jan – 16 Okt 2026"), "2026-10-16");
  assert.equal(tarikhDariTempoh("1 Jan - 31 Ogos 2026"), "2026-08-31");
  assert.equal(tarikhDariTempoh("1 Jan – 5 Dis 2026"), "2026-12-05");
  assert.equal(tarikhDariTempoh("tiada"), null);
});

test("kongsiDcs: angka Uk Ing 16 Okt 2026 (sama seperti salinan reka bentuk portal sekolah)", () => {
  const s = baca<DcsSnapshot>("dcs-2026-10-16.json");
  const d = kongsiDcs(s, "ABC1053");
  assert.ok(d);
  assert.deepEqual(d.murid, [20, 20]);
  assert.deepEqual(d.kelas, [3, 3]);
  assert.equal(d.skorT6, 4.03);
  assert.equal(d.pkg, "Seri Manjung");
  assert.equal(d.pkgT6Pct, 83);
  assert.equal(d.kedudukan, 3);
  assert.equal(d.tarikh, "2026-10-16");
  assert.equal(d.tarikhAkhir, "2026-12-01");
  assert.equal(kongsiDcs(s, "XYZ9999"), null);
});

test("kongsiDcs: skor sama = kedudukan sama; tiada skor = tiada kedudukan", () => {
  const sek = (kod: string, skorT6: number | null) => ({
    kod,
    nama: kod,
    pkg: "P",
    kelasSiap: 1,
    kelasJumlah: 1,
    muridSiap: 1,
    muridJumlah: 1,
    skorT6,
    skorT3: null,
    skorT5: null,
  });
  const s: DcsSnapshot = {
    tahun: 2027,
    capturedOn: "2027-03-01",
    sumber: "",
    jumlahPkgPerak: 1,
    pkg: [],
    sekolah: [sek("AAA0001", 4.5), sek("AAA0002", 4.5), sek("AAA0003", 4.0), sek("AAA0004", null)],
  };
  assert.equal(kongsiDcs(s, "AAA0002")?.kedudukan, 1);
  assert.equal(kongsiDcs(s, "AAA0003")?.kedudukan, 3);
  assert.equal(kongsiDcs(s, "AAA0004")?.kedudukan, null);
  assert.equal(kongsiDcs(s, "AAA0004")?.bilBerskor, 3);
  /* tiada PKG / tarikh akhir yang dikenali */
  assert.equal(kongsiDcs(s, "AAA0001")?.pkgT6Pct, null);
  assert.equal(kongsiDcs(s, "AAA0001")?.tarikhAkhir, null);
});

test("kongsiEsn: angka Uk Ing 16 Okt 2026 + purata murid sekolah rendah daerah", () => {
  const s = baca<EsnSnapshot>("esn-2026-10-16.json");
  const e = kongsiEsn(s, "ABC1053");
  assert.ok(e);
  assert.deepEqual(e.murid, [2, 166]);
  assert.deepEqual(e.kelas, [0, 6]);
  assert.equal(e.status, "proses");
  /* (167 + 168) / (1200 + 1193) */
  assert.equal(e.daerahMuridPct, 14);
  assert.equal(e.tarikhAkhir, "2026-12-06");
  assert.equal(kongsiEsn(s, "XYZ9999"), null);
});

test("kongsiDelima: terkini + trend tahun yang sama sahaja", () => {
  const b = (period: string, tempoh: string, muridPct: number | null, daerah: number, x: Partial<DelimaBaris> = {}): DelimaBaris => ({
    period,
    tempoh,
    capturedOn: `${period}-28`,
    daerahMuridPct: daerah,
    guruAktif: null,
    guruJumlah: null,
    muridAktif: null,
    muridJumlah: null,
    muridPct,
    ...x,
  });
  const d = kongsiDelima([
    b("2026-10", "1 Jan – 16 Okt 2026", 80.88, 52.35, { guruAktif: 42, guruJumlah: 42, muridAktif: 423, muridJumlah: 523 }),
    b("2025-12", "1 Jan – 31 Dis 2025", 60, 40),
    b("2026-08", "1 Jan – 31 Ogos 2026", 74.8, 39.9),
    b("2026-09", "1 Jan – 30 Sep 2026", null, 51.4),
  ]);
  assert.ok(d);
  assert.equal(d.tarikh, "2026-10-16");
  assert.deepEqual(d.guru, [42, 42]);
  assert.deepEqual(d.murid, [423, 523]);
  assert.equal(d.daerahMuridPct, 52.35);
  assert.deepEqual(
    d.bulanan.map((r) => [r.bulan, r.muridPct, r.daerahMuridPct]),
    [
      [8, 74.8, 39.9],
      [10, 80.88, 52.35],
    ],
  );
  assert.equal(kongsiDelima([]), null);
});

test("kongsiDelima: tempoh tanpa tarikh dikenali → tarikh bacaan; jumlah 0 → tiada pasangan", () => {
  const d = kongsiDelima([
    {
      period: "2026-11",
      tempoh: "",
      capturedOn: "2026-11-14",
      daerahMuridPct: 55,
      guruAktif: 0,
      guruJumlah: 0,
      muridAktif: 10,
      muridJumlah: 20,
      muridPct: 50,
    },
  ]);
  assert.equal(d?.tarikh, "2026-11-14");
  assert.equal(d?.guru, null);
  assert.deepEqual(d?.murid, [10, 20]);
});
