import assert from "node:assert/strict";
import test from "node:test";
import {
  bilanganBahanSeksyen,
  cariBahanPss,
  seksyenBagiSauh,
} from "../../lib/resources/cari-panduan-pss";
import {
  BILANGAN_BAHAN_PSS,
  SEKSYEN_PANDUAN_PSS,
  sauhItemPss,
} from "../../lib/resources/panduan-pss";

test("carian merentas semua bahagian, tanpa mengira huruf besar dan tanda baca", () => {
  assert.ok(cariBahanPss("CARTA organisasi").length >= 3);
  assert.ok(cariBahanPss("600-7/1/2").every((h) => h.kumpulan.includes("600-7/1/2")));
  assert.equal(cariBahanPss("tiada fail begini").length, 0);
  assert.equal(cariBahanPss("  ").length, 0);
});

test("setiap sauh bahagian dan item menemui bahagiannya", () => {
  for (const s of SEKSYEN_PANDUAN_PSS) {
    assert.equal(seksyenBagiSauh(s.id), s.id);
    for (const i of s.kumpulan.flatMap((k) => k.item ?? [])) {
      assert.equal(seksyenBagiSauh(sauhItemPss(i)), s.id);
    }
  }
  assert.equal(seksyenBagiSauh("entah"), null);
});

test("bilangan setiap bahagian berjumlah semua bahan", () => {
  const jumlah = SEKSYEN_PANDUAN_PSS.reduce((n, s) => n + bilanganBahanSeksyen(s), 0);
  assert.equal(jumlah, BILANGAN_BAHAN_PSS);
});
