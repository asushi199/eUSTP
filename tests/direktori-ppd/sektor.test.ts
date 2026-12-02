import assert from "node:assert/strict";
import test from "node:test";
import {
  SEKTOR_PPD,
  sektorDariJawatan,
  susunCadanganPegawai,
  type PegawaiPilihan,
} from "../../lib/direktori-ppd/sektor";

/** Kod `pegawai_ppd.sektor` → label SEKTOR_PPD. */
const LABEL: Record<string, string> = {
  PEMBELAJARAN: "Sektor Pembelajaran",
  PENGURUSAN_SEKOLAH: "Sektor Pengurusan Sekolah",
  PEMBANGUNAN_MURID: "Sektor Pembangunan Murid",
  PERANCANGAN: "Sektor Perancangan",
  PENGURUSAN: "Sektor Pengurusan",
  PENTAKSIRAN: "Unit Pentaksiran dan Peperiksaan",
  PSIKOLOGI_KAUNSELING: "Unit Psikologi dan Kaunseling",
  USTP: "Unit Sumber dan Teknologi Pendidikan (USTP)",
};

test("SEKTOR_PPD: 8 sektor/unit (kumpulan pegawai_ppd tanpa PPD_PENTADBIRAN)", () => {
  assert.equal(SEKTOR_PPD.length, 8);
  assert.deepEqual([...SEKTOR_PPD].sort(), Object.values(LABEL).sort());
});

test("sektorDariJawatan: sepadan dengan pengelasan pegawai_ppd (Dis 2026)", () => {
  // [kod sektor pegawai_ppd, jawatan] — semua gabungan aktif dalam pegawai_ppd.
  const pegawaiPpd: [string, string][] = [
    ["PEMBANGUNAN_MURID", "PENOLONG PPD (HAL EHWAL MURID)"],
    ["PEMBANGUNAN_MURID", "PENOLONG PPD (PEMBANGUNAN BAKAT MURID)"],
    ["PEMBANGUNAN_MURID", "TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PEMBANGUNAN MURID)"],
    ["PEMBELAJARAN", "PENOLONG PPD (PEMULIHAN KHAS)"],
    ["PEMBELAJARAN", "PENOLONG PPD (PENDIDIKAN ISLAM)"],
    ["PEMBELAJARAN", "PENOLONG PPD (PENDIDIKAN KHAS)"],
    ["PEMBELAJARAN", "SISC+ (BAHASA)"],
    ["PEMBELAJARAN", "SISC+ (SAINS & MATEMATIK)"],
    ["PEMBELAJARAN", "SISC+ (SAINS SOSIAL)"],
    ["PEMBELAJARAN", "SISC+ (TVET)"],
    ["PEMBELAJARAN", "TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PEMBELAJARAN)"],
    ["PENGURUSAN", "JURUTEKNIK KOMPUTER"],
    ["PENGURUSAN", "PEMANDU KENDERAAN"],
    ["PENGURUSAN", "PEMBANTU OPERASI"],
    ["PENGURUSAN", "PEMBANTU TADBIR (KEWANGAN)"],
    ["PENGURUSAN", "PEMBANTU TADBIR (P/O)"],
    ["PENGURUSAN", "PENOLONG AKAUNTAN"],
    ["PENGURUSAN", "PENOLONG JURUTERA"],
    ["PENGURUSAN", "PENOLONG JURUTERA (COS)"],
    ["PENGURUSAN", "PENOLONG PEGAWAI TADBIR"],
    ["PENGURUSAN", "PENOLONG PEGAWAI TEKNOLOGI MAKLUMAT"],
    ["PENGURUSAN_SEKOLAH", "PENOLONG PPD (MENENGAH DAN TINGKATAN 6)"],
    ["PENGURUSAN_SEKOLAH", "PENOLONG PPD (PENDIDIKAN SWASTA)"],
    ["PENGURUSAN_SEKOLAH", "PENOLONG PPD (PRASEKOLAH DAN RENDAH)"],
    ["PENGURUSAN_SEKOLAH", "SIP+"],
    ["PENGURUSAN_SEKOLAH", "TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PENGURUSAN SEKOLAH)"],
    ["PENTAKSIRAN", "PENOLONG PPD (PENTAKSIRAN & PEPERIKSAAN)"],
    ["PERANCANGAN", "PENOLONG PPD (PERANCANGAN)"],
    ["PERANCANGAN", "TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PERANCANGAN)"],
    ["PPD_PENTADBIRAN", "PEGAWAI PENDIDIKAN DAERAH"],
    ["PSIKOLOGI_KAUNSELING", "KAUNSELOR PENDIDIKAN DAERAH"],
    ["USTP", "PENOLONG PPD (SUMBER DAN TEKNOLOGI MAKLUMAT)"],
    ["USTP", "PENOLONG PPD (SUMBER DAN TEKNOLOGI PENDIDIKAN)"],
  ];
  for (const [kod, jawatan] of pegawaiPpd) {
    // PPD_PENTADBIRAN tidak disenaraikan → PPD sendiri tiada sektor (null).
    assert.equal(sektorDariJawatan(jawatan), LABEL[kod] ?? null, jawatan);
  }
});

test("sektorDariJawatan: variasi ejaan dalam direktori_ppd", () => {
  assert.equal(sektorDariJawatan("SISC+ ( MATEMATIK)"), "Sektor Pembelajaran");
  assert.equal(sektorDariJawatan("SISC+ (MATEMATIK )"), "Sektor Pembelajaran");
  assert.equal(sektorDariJawatan("PENOLONG PPD (PENTAKSIRAN & PEPERIKSAAN"), "Unit Pentaksiran dan Peperiksaan");
  assert.equal(sektorDariJawatan(""), null);
  assert.equal(sektorDariJawatan("JAWATAN TIDAK DIKENALI"), null);
});

test("susunCadanganPegawai: sektor dipilih didahulukan, carian merentas nama & jawatan", () => {
  const senarai: PegawaiPilihan[] = [
    { nama: "Ali", jawatan: "SISC+ (SAINS)", sektor: "Sektor Pembelajaran" },
    { nama: "Bala", jawatan: "SIP+", sektor: "Sektor Pengurusan Sekolah" },
    { nama: "Chong", jawatan: "PENOLONG PPD (PENDIDIKAN SWASTA)", sektor: "Sektor Pengurusan Sekolah" },
  ];
  const a = susunCadanganPegawai(senarai, "Sektor Pengurusan Sekolah", "");
  assert.deepEqual(a.sektorIni.map((p) => p.nama), ["Bala", "Chong"]);
  assert.deepEqual(a.lain.map((p) => p.nama), ["Ali"]);
  const b = susunCadanganPegawai(senarai, "", "sains");
  assert.deepEqual(b.sektorIni, []);
  assert.deepEqual(b.lain.map((p) => p.nama), ["Ali"]);
  const c = susunCadanganPegawai(senarai, "Sektor Pembelajaran", "ppd swasta");
  assert.deepEqual([...c.sektorIni, ...c.lain].map((p) => p.nama), ["Chong"]);
});
