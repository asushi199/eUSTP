import assert from "node:assert/strict";
import test from "node:test";
import { sektorDariJawatan, susunCadanganPegawai, type PegawaiPilihan } from "../../lib/direktori-ppd/sektor";

test("sektorDariJawatan: semua jawatan dalam Direktori PPD Manjung (Dis 2026)", () => {
  const jangka: [string, string | null][] = [
    ["PEGAWAI PENDIDIKAN DAERAH", null],
    ["TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PERANCANGAN)", "Sektor Perancangan"],
    ["TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PEMBELAJARAN)", "Sektor Pembelajaran"],
    ["TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PENGURUSAN SEKOLAH)", "Sektor Pengurusan Sekolah"],
    ["TIMBALAN PEGAWAI PENDIDIKAN DAERAH (PEMBANGUNAN MURID)", "Sektor Pembangunan Murid"],
    ["SIP+", "Sektor Pengurusan Sekolah"],
    ["SISC+ ( MATEMATIK)", "Sektor Pembelajaran"],
    ["SISC+ (BAHASA MELAYU)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (PERANCANGAN)", "Sektor Perancangan"],
    ["PENOLONG PPD (PENDIDIKAN ISLAM)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (PENDIDIKAN KHAS)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (PEMULIHAN KHAS)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (SUMBER DAN TEKNOLOGI MAKLUMAT)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (SUMBER DAN TEKNOLOGI PENDIDIKAN)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (PRASEKOLAH DAN RENDAH)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (MENENGAH DAN TINGKATAN 6)", "Sektor Pembelajaran"],
    ["PENOLONG PPD (PENDIDIKAN SWASTA)", "Sektor Pengurusan Sekolah"],
    ["PENOLONG PPD (PEMBANGUNAN BAKAT MURID)", "Sektor Pembangunan Murid"],
    ["PENOLONG PPD (HAL EHWAL MURID)", "Sektor Pembangunan Murid"],
    ["KAUNSELOR PENDIDIKAN DAERAH", "Sektor Pembangunan Murid"],
    ["PENOLONG PPD (PENTAKSIRAN & PEPERIKSAAN", "Sektor Pengurusan Sekolah"],
    ["PENOLONG PEGAWAI TADBIR", "Sektor Pengurusan"],
    ["PENOLONG AKAUNTAN", "Sektor Pengurusan"],
    ["PEMBANTU TADBIR (P/O)", "Sektor Pengurusan"],
    ["PENOLONG JURUTERA (COS)", "Sektor Pengurusan"],
    ["", null],
  ];
  for (const [jawatan, sektor] of jangka) {
    assert.equal(sektorDariJawatan(jawatan), sektor, jawatan);
  }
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
