import assert from "node:assert/strict";
import test from "node:test";
import {
  STATUS_HANTAR,
  BARIS_PAPAN_MAKS,
  bahagiHalaman,
  bezaData,
  binaDek,
  cariIndeks,
  huraiPerkara,
  jawapanSemuaPerkara,
  kiraPapanPemuka,
  kunciPapanPerkara,
  namaPendek,
  susunSenarai,
  tajukPerkara,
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

test("huraiPerkara: asingkan [SEKTOR], tajuk dan isi; teks bebas kekal penuh", () => {
  assert.deepEqual(huraiPerkara("[SEKTOR A]\r\nTajuk satu\r\n• x\r\n• y"), { sektor: "SEKTOR A", tajuk: "Tajuk satu", isi: "• x\n• y" });
  assert.deepEqual(huraiPerkara("[SEKTOR A]\r\nAyat tunggal."), { sektor: "SEKTOR A", tajuk: "Ayat tunggal.", isi: "" });
  assert.deepEqual(huraiPerkara("Ayat tunggal."), { sektor: "", tajuk: "", isi: "Ayat tunggal." });
  assert.deepEqual(huraiPerkara("[SEKTOR A]"), { sektor: "", tajuk: "", isi: "[SEKTOR A]" });
  const panjang = `${"kata ".repeat(60)}\nbaris dua`;
  assert.equal(huraiPerkara(panjang).tajuk, "");
  assert.equal(huraiPerkara(panjang).isi, panjang);
  assert.equal(tajukPerkara("[SEKTOR A]\nTajuk satu:\n• x"), "Tajuk satu");
});

test("susunSenarai: semua perkara sekali, ikut susunan, seimbang; kepala diulang & tidak bersendirian", () => {
  const bina = (sektor: string[]) =>
    kiraPapanPemuka({
      ...data,
      perkara: sektor.map((s, i) => ({ ...data.perkara[1]!, id: `q${i}`, para: String(i + 1), sort: i, perkara: s ? `[SEKTOR ${s}]\nTajuk ${i}` : `Tajuk ${i}` })),
    }).perkara;
  const ulang = (s: string, n: number) => Array.from({ length: n }, () => s);

  for (const bil of [2, 3]) {
    const baris = bina([...ulang("A", 6), ...ulang("B", 15), ...ulang("C", 2), ...ulang("D", 3), ...ulang("E", 6)]);
    const { lajur, tinggi } = susunSenarai(baris, bil);
    assert.ok(lajur.length <= bil);
    assert.equal(tinggi, Math.max(...lajur.map((l) => l.length)));
    assert.ok(tinggi <= Math.ceil((32 + 5) / bil) + 2, `lajur seimbang (${tinggi})`);
    assert.deepEqual(
      lajur.flat().flatMap((u) => (u.jenis === "perkara" ? [u.baris.para] : [])),
      baris.map((b) => b.para),
    );
    for (const l of lajur) {
      assert.equal(l[0]!.jenis, "sektor");
      assert.equal(l[l.length - 1]!.jenis, "perkara");
    }
  }
  // Tiada sektor / sektor berselang-seli: tiada kepala, susunan borang kekal.
  for (const s of [ulang("", 5), ["A", "B", "A", "B"]]) {
    const { lajur } = susunSenarai(bina(s), 2);
    assert.ok(lajur.flat().every((u) => u.jenis === "perkara"));
    assert.equal(lajur.flat().length, s.length);
  }
  assert.equal(susunSenarai([], 2).tinggi, 0);
});

test("Papan Pemuka: halaman automatik — semua perkara sekali, muat, sektor tidak dipotong jika boleh", () => {
  const dataSektor = (saiz: number[]): DataPentas => ({
    ...data,
    perkara: saiz.flatMap((n, s) =>
      Array.from({ length: n }, (_, i) => ({
        ...data.perkara[1]!,
        id: `s${s}-${i}`,
        para: `${s}.${i}`,
        sort: s * 1000 + i,
        perkara: `[SEKTOR ${s}]\nTajuk ${i}`,
      })),
    ),
  });
  const halaman = (d: DataPentas) => binaDek({ data: d }).flatMap((s) => (s.jenis === "papan-pemuka" ? [s] : []));

  const satu = halaman(dataSektor([6, 15, 2, 3, 6]));
  assert.equal(satu.length, 1);
  assert.equal(satu[0]!.tajuk, "Papan Pemuka");

  for (const saiz of [[19, 47, 6, 9, 19], [100], Array.from({ length: 100 }, () => 1), [20, 20, 20]]) {
    const d = dataSektor(saiz);
    const h = halaman(d);
    assert.ok(h.length > 1);
    assert.deepEqual(h.flatMap((s) => s.perkara.map((b) => b.perkaraId)), d.perkara.map((p) => p.id));
    h.forEach((s, i) => {
      assert.ok(s.tinggi <= BARIS_PAPAN_MAKS && s.lajur.length <= 2);
      assert.equal(s.kunci, i === 0 ? "papan-pemuka" : `papan-pemuka-${i + 1}`);
      assert.equal(s.tajuk, `Papan Pemuka ${i + 1}/${h.length}`);
      assert.deepEqual(s.kpi, h[0]!.kpi);
      assert.deepEqual(
        s.lajur.flat().flatMap((u) => (u.jenis === "perkara" ? [u.baris.perkaraId] : [])),
        s.perkara.map((b) => b.perkaraId),
      );
    });
  }

  // 3 sektor × 20: potongan jatuh di sempadan sektor.
  const tiga = halaman(dataSektor([20, 20, 20]));
  assert.equal(tiga.length, 2);
  assert.ok(tiga.every((s) => s.perkara.length % 20 === 0));

  // Sektor bersambung ke halaman 2: kepala "sambungan" dengan jumlah penuh sektor.
  const kepala = halaman(dataSektor([100]))[1]!.lajur[0]![0]!;
  assert.deepEqual(kepala, { jenis: "sektor", sektor: "SEKTOR 0", jumlah: 100, sambungan: true });

  // Kembali dari slaid perkara ke halaman yang betul.
  const dek = binaDek({ data: dataSektor([100]) });
  assert.equal(kunciPapanPerkara(dek, "s0-0"), "papan-pemuka");
  assert.equal(kunciPapanPerkara(dek, "s0-99"), "papan-pemuka-3");
  assert.equal(kunciPapanPerkara(dek, "tiada"), "papan-pemuka");
  assert.deepEqual(bahagiHalaman([]), [[]]);
});
