import assert from "node:assert/strict";
import test from "node:test";
import {
  STATUS_HANTAR,
  bezaData,
  binaDek,
  cariIndeks,
  jawapanSemuaPerkara,
  namaPendek,
  ukuranMozek,
  urutanSpotlight,
  type DataPentas,
} from "../../lib/maklum-balas/pembentangan";

const data: DataPentas = {
  borang: { tajuk: "Ujian", sektor: "Sektor Pembelajaran", pegawai: "Pegawai", tarikhTutup: "" },
  perkara: [
    { id: "p2", para: "2", mukaSurat: "", perkara: "SM sahaja", tindakan: "", sasaran: "SM", sekolahKhusus: [], aktif: true, sort: 2 },
    { id: "p1", para: "1", mukaSurat: "", perkara: "Semua", tindakan: "Buat", sasaran: "SEMUA", sekolahKhusus: [], aktif: true, sort: 1 },
    { id: "px", para: "9", mukaSurat: "", perkara: "Tidak aktif", tindakan: "", sasaran: "SEMUA", sekolahKhusus: [], aktif: false, sort: 3 },
  ],
  sekolah: [
    { code: "AEA0005", name: "SMK UJIAN LIMA" },
    { code: "ABA0001", name: "SK UJIAN SATU" },
    { code: "ABC0003", name: "SJK(C) UJIAN TIGA" },
  ],
  maklumBalas: [{ id: "j1", schoolCode: "AEA0005", tarikhHantar: "2026-12-02T01:00:00.000Z" }],
  items: [
    { id: "i1", maklumBalasId: "j1", perkaraId: "p1", status: "SELESAI", catatan: "a", pautanBukti: "", dipilih: true },
    { id: "i2", maklumBalasId: "j1", perkaraId: "p2", status: "BELUM", catatan: "b", pautanBukti: "", dipilih: false },
  ],
  dimuatPada: "2026-12-02T01:05:00.000Z",
};

test("binaDek: pembukaan → papan pemuka → perkara aktif (ikut susunan) → semua soalan → penutup", () => {
  const dek = binaDek({ data });
  assert.deepEqual(
    dek.map((s) => s.kunci),
    ["pembukaan", "papan-pemuka", "perkara-p1", "perkara-p2", "semua-soalan", "penutup"],
  );
  const p1 = dek[2]!;
  assert.equal(p1.jenis, "perkara");
  if (p1.jenis !== "perkara") return;
  assert.equal(p1.tajuk, "Perkara 1");
  assert.equal(p1.dijangka, 3);
  assert.equal(p1.dihantar, 1);
  // SR dahulu, kemudian SM; jawapan & Sorotan pada jubin.
  assert.deepEqual(p1.jubin.map((j) => j.kod), ["ABA0001", "ABC0003", "AEA0005"]);
  assert.equal(p1.jubin[2]!.status, "SELESAI");
  assert.equal(p1.jubin[2]!.sorotan, true);
  assert.equal(p1.jubin[0]!.status, null);
  assert.deepEqual(urutanSpotlight(p1.jubin), ["AEA0005"]);

  const p2 = dek[3]!;
  if (p2.jenis !== "perkara") return;
  assert.equal(p2.dijangka, 1, "perkara SM terpakai kepada SMK sahaja");

  const semua = dek[4]!;
  if (semua.jenis !== "semua-soalan") return;
  assert.equal(semua.sekolahDihantar, 1);
  assert.equal(semua.sekolahJumlah, 3);
  assert.equal(semua.jubin.find((j) => j.kod === "AEA0005")!.status, STATUS_HANTAR);

  const penutup = dek[5]!;
  if (penutup.jenis !== "penutup") return;
  assert.equal(penutup.peratusSelesai, 50);
});

test("bezaData: sekolah baharu / dikemas kini ditanda BARU", () => {
  const baru = {
    maklumBalas: [
      { id: "j1", schoolCode: "AEA0005", tarikhHantar: "2026-12-02T02:00:00.000Z" },
      { id: "j2", schoolCode: "ABA0001", tarikhHantar: "2026-12-02T02:00:00.000Z" },
    ],
  };
  assert.deepEqual([...bezaData(data, baru).maklumBalas].sort(), ["ABA0001", "AEA0005"]);
  assert.equal(bezaData(data, data).maklumBalas.size, 0);
});

test("cariIndeks: kekal pada kunci; perkara dibuang → slaid pertama bab yang sama", () => {
  const dek = binaDek({ data });
  assert.equal(cariIndeks(dek, "perkara-p2", "maklum-balas"), 3);
  assert.equal(cariIndeks(dek, "perkara-hilang", "maklum-balas"), 1);
});

test("jawapanSemuaPerkara: perkara aktif terpakai sahaja, ikut susunan", () => {
  const r = jawapanSemuaPerkara(data, "AEA0005");
  assert.deepEqual(r.baris.map((b) => b.perkara.id), ["p1", "p2"]);
  assert.equal(r.baris[1]!.item?.status, "BELUM");
  assert.deepEqual(jawapanSemuaPerkara(data, "ABA0001").baris.map((b) => b.perkara.id), ["p1"]);
});

test("namaPendek & ukuranMozek", () => {
  assert.equal(namaPendek("SJK(C) UJIAN TIGA"), "SJK(C) Ujian Tiga");
  const besar = ukuranMozek(100, 1028, 820);
  assert.ok(besar.lajur >= 6 && besar.fon >= 12);
  const kecil = ukuranMozek(2, 1028, 820);
  assert.ok(kecil.w <= 420 && kecil.fon > besar.fon);
});
