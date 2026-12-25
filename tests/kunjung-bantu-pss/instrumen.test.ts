import assert from "node:assert/strict";
import test from "node:test";
import {
  ITEM_PENGURUSAN,
  bersihJawapanPss,
  semakLengkapPss,
  tanpaTelefon,
  type JawapanPss,
} from "../../lib/kunjung-bantu-pss/instrumen";

/** Jawapan lengkap seperti yang disimpan sebelum medan guru & pasukan TV PSS wujud. */
const lama = {
  pengurusan: Object.fromEntries(ITEM_PENGURUSAN.map((i) => [i.id, "LENGKAP"])),
  sistemAutomasi: "TIADA",
  namaSistem: "",
  bilBuku: "5000",
  enrolmen: "350",
  bahanTambahan: "TIDAK",
  tahunBahanTambahan: "",
  linkTvpss: "https://www.youtube.com/@contoh",
  catatan: "",
};

test("rekod lama tanpa medan TV PSS baharu dibaca sebagai kosong", () => {
  const j = bersihJawapanPss(lama);
  assert.equal(j.guruTvpss, "");
  assert.equal(j.pasukanTvpss, "");
  assert.equal(j.linkTvpss, lama.linkTvpss);
});

test("guru, telefon dan nama pasukan TV PSS wajib jika ada Kelab TVPSS", () => {
  const j: JawapanPss = bersihJawapanPss(lama);
  assert.match(semakLengkapPss(j, true) ?? "", /mempunyai Kelab TVPSS/);
  j.adaKelabTvpss = "YA";
  assert.match(semakLengkapPss(j, true) ?? "", /guru bertanggungjawab TV PSS/);
  j.guruTvpss = "Cikgu A";
  assert.match(semakLengkapPss(j, true) ?? "", /nombor telefon/);
  j.telGuruTvpss = "03123";
  assert.match(semakLengkapPss(j, true) ?? "", /nombor telefon/);
  j.telGuruTvpss = "0123456789";
  assert.match(semakLengkapPss(j, true) ?? "", /nama pasukan TV PSS/);
  j.pasukanTvpss = "Pasukan B";
  assert.equal(semakLengkapPss(j, true), null);
});

test("medan TV PSS dikekalkan dan dipangkas semasa dibersihkan", () => {
  const j = bersihJawapanPss({ ...lama, guruTvpss: "  Cikgu A ", pasukanTvpss: "x".repeat(300) });
  assert.equal(j.guruTvpss, "Cikgu A");
  assert.equal(j.pasukanTvpss.length, 200);
});

test("telefon diseragamkan dan tidak disimpan dalam draf pelayan", () => {
  const j = bersihJawapanPss({ ...lama, guruTvpss: "Cikgu A", telGuruTvpss: "+60 12-345 6789" });
  assert.equal(j.telGuruTvpss, "0123456789");
  const draf = tanpaTelefon(j);
  assert.equal(draf.telGuruTvpss, "");
  assert.equal(draf.guruTvpss, "Cikgu A");
});

test("tiada Kelab TVPSS: butiran tidak wajib dan tidak disimpan", () => {
  const j = bersihJawapanPss({
    ...lama,
    adaKelabTvpss: "TIDAK",
    guruTvpss: "Cikgu A",
    telGuruTvpss: "0123456789",
    pasukanTvpss: "Pasukan B",
  });
  assert.deepEqual([j.linkTvpss, j.guruTvpss, j.telGuruTvpss, j.pasukanTvpss], ["", "", "", ""]);
  assert.equal(semakLengkapPss(j, true), null);
});

test("Ya tanpa pautan saluran ditolak", () => {
  const j = bersihJawapanPss({ ...lama, adaKelabTvpss: "YA", linkTvpss: "" });
  assert.match(semakLengkapPss(j, true) ?? "", /pautan saluran/);
});
