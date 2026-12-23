import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { aktivitiSchema } from "../../lib/takwim/input";
import {
  agendaBulan,
  barGantt,
  berterusan,
  bolehUrusTakwim,
  labelJulat,
  labelMasa,
  labelPendek,
  mingguBulan,
  ringkasanTahun,
  skopAkhir,
  tajukSentra,
  tapisTakwim,
  type AktivitiTakwim,
  type SesiTakwim,
} from "../../lib/takwim/takwim";
import { cutiBulan, cutiDalamJulat, petakBulan } from "../../lib/takwim/cuti";

let id = 0;
const sesi = (mula: string, tamat = mula, jenis: SesiTakwim["jenis"] = "TARIKH"): SesiTakwim => ({
  id: ++id,
  jenis,
  mula: `${mula}T08:00`,
  tamat: `${tamat}T17:00`,
  catatan: "",
  sentraStatus: "SIAP",
  sentraRalat: null,
});
const aktiviti = (s: SesiTakwim[], extra: Partial<AktivitiTakwim> = {}): AktivitiTakwim => ({
  id: ++id,
  fokus: "PENGURUSAN",
  peringkat: "DAERAH",
  aktiviti: "Taklimat",
  sasaran: "",
  lokasi: "",
  pelaksana: "",
  perluPpd: false,
  skop: "sektor",
  kategori: "rancangan",
  bolehUrus: true,
  sesi: s,
  ...extra,
});

test("minggu bulan sama seperti lampiran takwim: M1 berakhir Ahad pertama", () => {
  assert.deepEqual(mingguBulan(2027, 1).slice(0, 2), [
    { no: 1, mula: 1, tamat: 3 },
    { no: 2, mula: 4, tamat: 10 },
  ]);
  assert.equal(mingguBulan(2027, 2).length, 4);
  assert.equal(mingguBulan(2027, 5).at(-1)?.no, 6);
  assert.equal(mingguBulan(2027, 5).at(-1)?.tamat, 31);
});

test("agenda: sesi merentas bulan dipapar pada hari pertama; TEMPOH diasingkan", () => {
  const a = aktiviti([sesi("2027-01-30", "2027-02-02"), sesi("2027-01-01", "2027-12-31", "TEMPOH")]);
  const jan = agendaBulan([a], 2027, 1);
  const feb = agendaBulan([a], 2027, 2);
  assert.equal(jan.minggu[0].hari[0].tarikh, "2027-01-30");
  assert.equal(feb.minggu[0].hari[0].tarikh, "2027-02-01");
  assert.equal(feb.bilangan, 1);
  assert.equal(feb.tempoh.length, 1);
  assert.equal(agendaBulan([a], 2027, 3).minggu.length, 0);
});

test("ringkasan bulan mengira aktiviti bertarikh sahaja; berterusan = tiada tarikh tertentu", () => {
  const terus = aktiviti([sesi("2027-01-01", "2027-12-31", "TEMPOH")]);
  const campur = aktiviti([sesi("2027-03-08", "2027-04-11", "TEMPOH"), sesi("2027-06-16")], { perluPpd: true });
  const r = ringkasanTahun([terus, campur], 2027);
  assert.deepEqual(r[5], { bulan: 6, bilangan: 1, ppd: true });
  assert.deepEqual(r[2], { bulan: 3, bilangan: 0, ppd: false });
  assert.equal(berterusan(terus), true);
  assert.equal(berterusan(campur), false);
});

test("kiraan cuti Perak 2027 sepadan dengan hari persekolahan rasmi KPM (Kumpulan B)", () => {
  // KPM tidak menolak kelepasan am negeri (berbeza antara negeri) dan cuti ganti 8 Jun yang belum disahkan.
  const negeri = ["Tahun Baharu", "Hari Thaipusam", "Hari Nuzul Al-Quran", "Hari Keputeraan Sultan Perak"];
  const rasmi: [string, string, number][] = [
    ["2027-01-04", "2027-01-31", 20], ["2027-02-01", "2027-02-28", 14], ["2027-03-01", "2027-03-05", 5],
    ["2027-03-15", "2027-03-31", 13], ["2027-04-01", "2027-04-30", 22], ["2027-05-01", "2027-05-21", 10],
    ["2027-06-07", "2027-06-30", 17], ["2027-07-01", "2027-07-31", 22], ["2027-08-01", "2027-08-27", 19],
    ["2027-09-06", "2027-09-30", 18], ["2027-10-01", "2027-10-31", 18], ["2027-11-01", "2027-11-30", 22],
    ["2027-12-01", "2027-12-03", 3],
  ];
  for (const [mula, tamat, jumlah] of rasmi) {
    let n = 0;
    for (let t = Date.parse(mula); t <= Date.parse(tamat); t += 86_400_000) {
      const d = new Date(t);
      if (d.getUTCDay() % 6 === 0) continue;
      const iso = d.toISOString().slice(0, 10);
      if (!cutiDalamJulat(iso, iso).some((c) => c.jenis !== "puasa" && !negeri.includes(c.nama) && !c.nama.includes("belum disahkan"))) n += 1;
    }
    assert.equal(n, jumlah, mula);
  }
});

test("kalendar bulan bermula Ahad; cuti merentas bulan muncul pada kedua-dua bulan", () => {
  const mei = petakBulan(2027, 5);
  assert.equal(mei[0][6], "2027-05-01"); // Sabtu
  assert.equal(mei.flat().filter(Boolean).length, 31);
  for (const b of [5, 6]) assert.ok(cutiBulan(2027, b).some((c) => c.nama === "Cuti Pertengahan Tahun"));
  assert.equal(cutiBulan(2027, 7).length, 0);
  const puasa = (iso: string) => cutiDalamJulat(iso, iso).some((c) => c.jenis === "puasa");
  assert.deepEqual(["2027-02-07", "2027-02-08", "2027-03-09", "2027-03-10"].map(puasa), [false, true, true, false]);
});

test("Gantt: bar kekal dalam carta dan tidak bertindih dalam lorong yang sama", () => {
  const { bar, lorong } = barGantt(
    2027,
    [sesi("2027-06-16", "2027-06-18"), sesi("2027-06-21", "2027-06-22"), sesi("2027-12-31")],
    720,
    () => 30,
  );
  assert.equal(lorong, 2);
  for (const b of bar) {
    assert.ok(b.kiri >= 0 && b.kiri + b.lebar <= 100.0001);
  }
  const setahun = barGantt(2027, [sesi("2027-01-01", "2027-12-31", "TEMPOH")], 720, () => 7).bar[0];
  assert.equal(Math.round(setahun.lebar), 100);
});

test("label tarikh & masa", () => {
  assert.equal(labelJulat("2027-07-06T08:00", "2027-07-08T17:00"), "6–8 Jul");
  assert.equal(labelPendek(sesi("2027-02-28", "2027-03-03")), "28/2–3/3");
  assert.equal(labelMasa(sesi("2027-01-04")), "Sepanjang hari");
  assert.equal(labelMasa({ mula: "2027-01-19T14:00", tamat: "2027-01-19T17:00" }), "14:00");
  assert.equal(labelMasa(sesi("2027-07-06", "2027-07-08")), "3 hari");
  assert.equal(tajukSentra("JKPA", "Bil. 1/2027"), "JKPA (Bil. 1/2027)");
});

test("penapis: fokus, carian dan Tuan PPD", () => {
  const s = [
    aktiviti([sesi("2027-01-04")], { lokasi: "Dewan Bestari", perluPpd: true }),
    aktiviti([sesi("2027-01-05")], { fokus: "UPTP", aktiviti: "Asas Drone" }),
  ];
  const t = (x: Partial<Parameters<typeof tapisTakwim>[1]>) =>
    tapisTakwim(s, { fokus: [], carian: "", ppdSahaja: false, ...x }).length;
  assert.equal(t({}), 2);
  assert.equal(t({ fokus: ["UPTP"] }), 1);
  assert.equal(t({ carian: "  BESTARI " }), 1);
  assert.equal(t({ ppdSahaja: true }), 1);
  assert.equal(t({ carian: "tiada" }), 0);
});

test("kebenaran", () => {
  assert.equal(bolehUrusTakwim({ id: 1, peranan: "Pegawai" }, null), true);
  assert.equal(bolehUrusTakwim({ id: 1, peranan: "PKG_Admin" }, 1), true);
  assert.equal(bolehUrusTakwim({ id: 1, peranan: "PKG_Admin" }, 2), false);
  assert.equal(bolehUrusTakwim({ id: 1, peranan: "PKG_Admin" }, null), false);
  assert.equal(skopAkhir("Pegawai", "ppd"), null);
  assert.equal(skopAkhir("Pegawai", "ppd", "ppd"), "ppd");
  assert.equal(skopAkhir("Pegawai", "sektor", "ppd"), null);
  assert.equal(skopAkhir("Admin", "ppd"), "ppd");
});

test("input menolak tarikh terbalik dan tahun lain", () => {
  const asas = { tahun: 2027, fokus: "UPSP", aktiviti: "X" };
  const cuba = (mula: string, tamat: string) =>
    aktivitiSchema.safeParse({ ...asas, sesi: [{ jenis: "TARIKH", mula, tamat }] }).success;
  assert.equal(cuba("2027-01-04T08:00", "2027-01-04T17:00"), true);
  assert.equal(cuba("2027-01-04T17:00", "2027-01-04T08:00"), false);
  assert.equal(cuba("2026-12-31T08:00", "2027-01-01T17:00"), false);
  assert.equal(aktivitiSchema.safeParse({ ...asas, sesi: [] }).success, false);
});

test("data 2027 sah dan semua tarikh jatuh pada hari bekerja", () => {
  const data = JSON.parse(readFileSync("scripts/data/takwim-2027.json", "utf8"));
  for (const a of data.aktiviti) {
    const r = aktivitiSchema.safeParse({ ...a, tahun: data.tahun });
    assert.ok(r.success, a.aktiviti);
    for (const s of r.data.sesi.filter((x) => x.jenis === "TARIKH")) {
      for (const t of [s.mula, s.tamat]) {
        const hari = new Date(`${t.slice(0, 10)}T00:00:00Z`).getUTCDay();
        assert.ok(hari >= 1 && hari <= 5, `${a.aktiviti} ${t}`);
      }
    }
  }
});
