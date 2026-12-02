import assert from "node:assert/strict";
import test from "node:test";
import { borangTerbuka, statusBorang, tambahHari } from "../../lib/maklum-balas/enums";
import { pecahTampal, tafsirJadualItem, tafsirSasaran } from "../../lib/maklum-balas/import-item";
import { binaAnalisis, hitungKemajuan } from "../../lib/maklum-balas/ringkasan";
import { itemUntukSekolah } from "../../lib/maklum-balas/sasaran";
import { isKodAwam, isTokenUrus } from "../../lib/maklum-balas/url";
import { itemLengkap, sahkanJawapan, type TetapanJawapan } from "../../lib/maklum-balas/validation";

const SK = { code: "ABA1001", name: "SK CONTOH", zone: "PKG A" };
const SJKC = { code: "ABC1002", name: "SJK(C) CONTOH", zone: "PKG A" };
const SMK = { code: "AEA1003", name: "SMK CONTOH", zone: "PKG B" };

/* ------------------------------ import pukal ------------------------------ */

test("pecahTampal: TSV dari Excel termasuk sel berbilang baris berpetik", () => {
  const t = 'Bil\tPerkara\n1\t"Baris satu\nbaris dua"\n2\tBiasa\n';
  assert.deepEqual(pecahTampal(t), [
    ["Bil", "Perkara"],
    ["1", "Baris satu\nbaris dua"],
    ["2", "Biasa"],
  ]);
});

test("tafsirSasaran: teks bebas", () => {
  assert.equal(tafsirSasaran(""), "SEMUA");
  assert.equal(tafsirSasaran("Sekolah Rendah"), "SR");
  assert.equal(tafsirSasaran("menengah"), "SM");
  assert.equal(tafsirSasaran("SJK"), "SJK");
  assert.equal(tafsirSasaran("entah"), null);
});

test("tafsirJadualItem: pengepala dikenal, lajur boleh bertukar susunan", () => {
  const h = tafsirJadualItem(
    [
      ["Perkara", "Bil.", "Sasaran", "Kod sekolah khusus"],
      ["Isu pertama", "1", "SR", ""],
      ["Isu kedua", "", "", "ABA1001, abc1002"],
      ["", "", "", ""],
    ],
    { kodSah: new Set(["ABA1001", "ABC1002"]) },
  );
  assert.equal(h.adaPengepala, true);
  assert.equal(h.ralat.length, 0);
  assert.equal(h.items.length, 2);
  assert.equal(h.items[0]!.item.bil, "1");
  assert.equal(h.items[0]!.item.sasaran, "SR");
  assert.equal(h.items[1]!.item.bil, "2", "bil kosong → auto");
  assert.deepEqual(h.items[1]!.item.sekolahKhusus, ["ABA1001", "ABC1002"]);
});

test("tafsirJadualItem: tanpa pengepala ikut susunan templat; ralat dilaporkan mengikut baris", () => {
  const h = tafsirJadualItem(
    [
      ["1", "Perkara sah", "Tindakan", "", "SM", ""],
      ["2", "x", "", "", "", ""],
      ["3", "Sasaran pelik", "", "", "XYZ", ""],
      ["4", "Kod tiada", "", "", "", "ZZZ9999"],
    ],
    { bilMula: 5, kodSah: new Set(["ABA1001"]) },
  );
  assert.equal(h.adaPengepala, false);
  assert.equal(h.items.length, 1);
  assert.deepEqual(
    h.ralat.map((r) => r.baris),
    [2, 3, 4],
  );
});

/* ------------------------------ sasaran ------------------------------ */

test("itemUntukSekolah: SR/SM/SJK + sekolah khusus + tidak aktif", () => {
  const items = [
    { id: "a", sasaran: "SEMUA", sekolahKhusus: [] },
    { id: "b", sasaran: "SR", sekolahKhusus: [] },
    { id: "c", sasaran: "SM", sekolahKhusus: [] },
    { id: "d", sasaran: "SJK", sekolahKhusus: [] },
    { id: "e", sasaran: "SEMUA", sekolahKhusus: ["AEA1003"] },
    { id: "f", sasaran: "SEMUA", sekolahKhusus: [], aktif: false },
  ];
  const ids = (s: { code: string; name: string }) => itemUntukSekolah(items, s).map((i) => i.id);
  assert.deepEqual(ids(SK), ["a", "b"]);
  assert.deepEqual(ids(SJKC), ["a", "b", "d"]);
  assert.deepEqual(ids(SMK), ["a", "c", "e"]);
});

/* ------------------------------ jawapan ------------------------------ */

const T: TetapanJawapan = { catatanMin: 30, modBukti: "PILIHAN", bolehGambar: true };
const asas = { namaPengisi: "Puan A", jawatanPengisi: "Guru Besar" };
const panjang = "Catatan yang cukup panjang untuk lulus semakan minimum.";

test("sahkanJawapan: catatan minimum kecuali Tidak Berkaitan; 0 = pilihan", () => {
  const terpakai = [{ id: "i1", bil: "1" }];
  const pendek = { itemId: "i1", status: "SELESAI", catatan: "pendek", pautanBukti: "" };
  assert.equal(sahkanJawapan({ ...asas, items: [pendek] }, terpakai, T).ok, false);
  assert.equal(
    sahkanJawapan({ ...asas, items: [{ ...pendek, status: "TIDAK_BERKAITAN" }] }, terpakai, T).ok,
    true,
  );
  assert.equal(sahkanJawapan({ ...asas, items: [pendek] }, terpakai, { ...T, catatanMin: 0 }).ok, true);
});

test("sahkanJawapan: bukti WAJIB hanya bagi Selesai / Dalam Pelaksanaan", () => {
  const terpakai = [{ id: "i1", bil: "1" }];
  const W: TetapanJawapan = { ...T, modBukti: "WAJIB" };
  const it = { itemId: "i1", status: "SELESAI", catatan: panjang, pautanBukti: "" };
  assert.equal(sahkanJawapan({ ...asas, items: [it] }, terpakai, W).ok, false);
  assert.equal(
    sahkanJawapan({ ...asas, items: [{ ...it, pautanBukti: "https://contoh.my/bukti" }] }, terpakai, W).ok,
    true,
  );
  assert.equal(sahkanJawapan({ ...asas, items: [{ ...it, status: "BELUM" }] }, terpakai, W).ok, true);
  assert.equal(itemLengkap({ ...it, fotoBukti: [] }, W), false);
  assert.equal(itemLengkap({ ...it, fotoBukti: ["drive/abcdefghijk"] }, W), true);
  assert.equal(itemLengkap({ ...it, fotoBukti: ["drive/abcdefghijk"] }, { ...W, bolehGambar: false }), false);
});

test("sahkanJawapan: mod TIADA / gambar tidak dibenarkan mengosongkan bukti", () => {
  const terpakai = [{ id: "i1", bil: "1" }];
  const it = {
    itemId: "i1",
    status: "SELESAI",
    catatan: panjang,
    pautanBukti: "https://contoh.my",
    fotoBukti: ["drive/abcdefghijk"],
  };
  const tiada = sahkanJawapan({ ...asas, items: [it] }, terpakai, { ...T, modBukti: "TIADA" });
  assert.ok(tiada.ok);
  assert.equal(tiada.data.items[0]!.pautanBukti, "");
  assert.deepEqual(tiada.data.items[0]!.fotoBukti, []);
  const tanpaGambar = sahkanJawapan({ ...asas, items: [it] }, terpakai, { ...T, bolehGambar: false });
  assert.ok(tanpaGambar.ok);
  assert.deepEqual(tanpaGambar.data.items[0]!.fotoBukti, []);
});

test("sahkanJawapan: menolak perkara luar senarai, berganda, dan pautan bukan http", () => {
  const terpakai = [{ id: "i1", bil: "1" }];
  const it = { itemId: "i1", status: "SELESAI", catatan: panjang, pautanBukti: "" };
  assert.equal(sahkanJawapan({ ...asas, items: [{ ...it, itemId: "lain" }] }, terpakai, T).ok, false);
  assert.equal(sahkanJawapan({ ...asas, items: [it, it] }, terpakai, T).ok, false);
  assert.equal(
    sahkanJawapan({ ...asas, items: [{ ...it, pautanBukti: "javascript:alert(1)" }] }, terpakai, T).ok,
    false,
  );
});

/* ------------------------------ status borang ------------------------------ */

test("borangTerbuka / statusBorang", () => {
  const kini = new Date("2026-12-02T04:00:00Z"); // 12 tengah hari KL
  const hari = "2026-12-02";
  const asasB = { dibuka: true, digantung: false, tarikhTutup: hari, tarikhTutupMaks: tambahHari(hari, 30) };
  assert.equal(borangTerbuka(asasB, kini), true, "hari tutup masih dibenarkan");
  assert.equal(borangTerbuka({ ...asasB, tarikhTutup: "2026-12-01" }, kini), false);
  assert.equal(borangTerbuka({ ...asasB, tarikhTutupMaks: "2026-12-01" }, kini), false, "had USTP mengatasi");
  assert.equal(borangTerbuka({ ...asasB, digantung: true }, kini), false);
  assert.equal(borangTerbuka({ ...asasB, tarikhTutup: null }, kini), false);
  assert.equal(statusBorang({ ...asasB, dibuka: false, pertamaDibuka: null }, kini), "DRAF");
  assert.equal(statusBorang({ ...asasB, dibuka: false, pertamaDibuka: kini }, kini), "DITUTUP");
  assert.equal(statusBorang({ ...asasB, digantung: true, pertamaDibuka: kini }, kini), "DIGANTUNG");
  assert.equal(statusBorang({ ...asasB, pertamaDibuka: kini }, kini), "DIBUKA");
});

/* ------------------------------ ringkasan ------------------------------ */

test("hitungKemajuan + binaAnalisis: sekolah dijangka ikut sasaran", () => {
  const items = [
    { id: "a", bil: "1", perkara: "Semua", sasaran: "SEMUA", sekolahKhusus: [], sort: 1, aktif: true },
    { id: "b", bil: "2", perkara: "SM sahaja", sasaran: "SM", sekolahKhusus: [], sort: 2, aktif: true },
  ];
  const sekolah = [SK, SJKC, SMK];
  const k = hitungKemajuan(sekolah, items, new Set(["AEA1003"]));
  assert.equal(k.dijangka, 3);
  assert.equal(k.dihantar, 1);
  assert.deepEqual(
    k.belumMengikutZon.map((g) => g.zon),
    ["PKG A"],
  );
  const a = binaAnalisis({
    items,
    sekolah,
    jawapan: [{ id: "j1", schoolCode: "AEA1003" }],
    jawapanItem: [
      { jawapanId: "j1", itemId: "a", status: "SELESAI" },
      { jawapanId: "j1", itemId: "b", status: "BELUM" },
    ],
  });
  assert.equal(a.sekolahDihantar, 1);
  assert.equal(a.baris[0]!.dijangka, 3);
  assert.equal(a.baris[1]!.dijangka, 1);
  assert.equal(a.baris[1]!.bilangan.BELUM, 1);
});

test("format kod awam & token urus", () => {
  assert.equal(isKodAwam("K7Q2MX"), true);
  assert.equal(isKodAwam("K7Q2M0"), false, "0 tidak dalam abjad");
  assert.equal(isKodAwam("k7q2mx"), false);
  assert.equal(isTokenUrus("a".repeat(43)), true);
  assert.equal(isTokenUrus("a".repeat(42)), false);
});
