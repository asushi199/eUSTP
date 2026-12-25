import assert from "node:assert/strict";
import test from "node:test";
import { gabungGpTvpss } from "../../lib/direktori/config";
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

test("guru, telefon dan nama pasukan TV PSS pilihan; telefon disemak jika diisi", () => {
  const j: JawapanPss = bersihJawapanPss(lama);
  assert.equal(semakLengkapPss(j, true), null);
  j.telGuruTvpss = "03123";
  assert.match(semakLengkapPss(j, true) ?? "", /telefon guru TV PSS tidak sah/);
  j.telGuruTvpss = "0123456789";
  assert.equal(semakLengkapPss(j, true), null);
});

test("medan kosong tidak memadam GP TVPSS dalam Direktori", () => {
  const semasa = { teacherName: "Cikgu A", phoneNormalized: "60123456789" };
  assert.equal(gabungGpTvpss(semasa, "", ""), null);
  assert.equal(gabungGpTvpss(semasa, "", "0111111111"), null);
  assert.equal(gabungGpTvpss(semasa, "CIKGU A", ""), null);
  assert.deepEqual(gabungGpTvpss(semasa, "Cikgu A", "0111111111"), {
    teacherName: "Cikgu A",
    phoneNormalized: "60111111111",
  });
  // Guru bertukar: telefon guru lama tidak dibawa kepada guru baharu.
  assert.deepEqual(gabungGpTvpss(semasa, "Cikgu B", ""), { teacherName: "Cikgu B", phoneNormalized: "" });
  assert.deepEqual(gabungGpTvpss(undefined, "Cikgu B", ""), { teacherName: "Cikgu B", phoneNormalized: "" });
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
