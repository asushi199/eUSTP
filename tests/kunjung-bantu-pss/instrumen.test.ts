import assert from "node:assert/strict";
import test from "node:test";
import {
  ITEM_PENGURUSAN,
  bersihJawapanPss,
  semakLengkapPss,
  senaraiPautanTvpss,
  tanpaTelefon,
  tetapkanPenyelaras,
  type JawapanPss,
} from "../../lib/kunjung-bantu-pss/instrumen";

/** Jawapan lengkap seperti yang disimpan sebelum soalan TVPSS baharu wujud. */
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
const semak = (j: JawapanPss, gpmAdaTelefon = true) => semakLengkapPss(j, true, gpmAdaTelefon) ?? "";

test("rekod lama: soalan baharu kosong, pautan lama masuk medan yang sepadan", () => {
  const j = bersihJawapanPss(lama);
  assert.deepEqual([j.penyelarasTvpss, j.adaKelabTvpss, j.guruTvpss, j.pasukanTvpss], ["", "", "", ""]);
  assert.equal(j.linkYt, lama.linkTvpss);
  assert.equal(j.linkTvpss, "");
  assert.equal(bersihJawapanPss({ ...lama, linkTvpss: "https://m.facebook.com/x" }).linkFb, "https://m.facebook.com/x");
  assert.equal(bersihJawapanPss({ ...lama, linkTvpss: "https://vt.tiktok.com/x" }).linkTt, "https://vt.tiktok.com/x");
});

test("pautan lama daripada hos lain kekal dan masih dipaparkan", () => {
  const j = bersihJawapanPss({ ...lama, linkTvpss: "https://notyoutube.com/x" });
  assert.equal(j.linkYt, "");
  assert.deepEqual(senaraiPautanTvpss(j), [{ label: "Saluran", url: "https://notyoutube.com/x" }]);
});

test("penyelaras GPM: nama dari Direktori, telefon Direktori tidak disimpan", () => {
  const j = bersihJawapanPss({ ...lama, penyelarasTvpss: "GPM", adaKelabTvpss: "TIDAK", telGuruTvpss: "0111111111" });
  const a = tetapkanPenyelaras(j, { nama: "Cikgu G", adaTelefon: true });
  assert.deepEqual([a.guruTvpss, a.telGuruTvpss], ["Cikgu G", ""]);
  assert.equal(semak(a), "");
  // Direktori tiada telefon GPM: nombor mesti diisi, dan dikekalkan.
  assert.match(semak(a, false), /nombor telefon/);
  const b = tetapkanPenyelaras(j, { nama: "Cikgu G", adaTelefon: false });
  assert.equal(b.telGuruTvpss, "0111111111");
  assert.equal(semak(b, false), "");
});

test("penyelaras guru lain: nama dan telefon wajib", () => {
  const j = bersihJawapanPss({ ...lama, adaKelabTvpss: "TIDAK" });
  assert.match(semak(j), /pilih Penyelaras/);
  j.penyelarasTvpss = "LAIN";
  assert.match(semak(j), /nama Penyelaras/);
  j.guruTvpss = "Cikgu A";
  j.telGuruTvpss = "03123";
  assert.match(semak(j), /nombor telefon/);
  j.telGuruTvpss = "0123456789";
  assert.equal(semak(j), "");
  assert.equal(tetapkanPenyelaras(j, { nama: "Cikgu G", adaTelefon: true }).guruTvpss, "Cikgu A");
});

test("nama TVPSS hanya wajib jika ada kelab, dan tidak disimpan jika tiada", () => {
  const asas = { ...lama, penyelarasTvpss: "GPM", pasukanTvpss: "TVPSS SKABC" };
  assert.match(semak(bersihJawapanPss(asas)), /mempunyai Kelab TVPSS/);
  assert.equal(semak(bersihJawapanPss({ ...asas, adaKelabTvpss: "YA" })), "");
  assert.match(semak(bersihJawapanPss({ ...asas, adaKelabTvpss: "YA", pasukanTvpss: "" })), /nama TVPSS/);
  const tiada = bersihJawapanPss({ ...asas, adaKelabTvpss: "TIDAK" });
  assert.equal(tiada.pasukanTvpss, "");
  assert.equal(tiada.linkYt, lama.linkTvpss);
  assert.equal(semak(tiada), "");
});

test("media sosial pilihan, tetapi mesti pautan jika diisi", () => {
  const j = bersihJawapanPss({ ...lama, linkTvpss: "", penyelarasTvpss: "GPM", adaKelabTvpss: "TIDAK" });
  assert.equal(semak(j), "");
  j.linkFb = "TVPSS SKABC";
  assert.match(semak(j), /Facebook/);
});

test("telefon diseragamkan dan tidak disimpan dalam draf pelayan", () => {
  const j = bersihJawapanPss({ ...lama, guruTvpss: "Cikgu A", telGuruTvpss: "+60 12-345 6789" });
  assert.equal(j.telGuruTvpss, "0123456789");
  const draf = tanpaTelefon(j);
  assert.equal(draf.telGuruTvpss, "");
  assert.equal(draf.guruTvpss, "Cikgu A");
});
