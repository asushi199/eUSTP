/**
 * CSV jawapan alat Maklum Balas Sekolah (tulen). BOM UTF-8 supaya Excel membaca dengan betul;
 * sel yang bermula `= + - @` diawali `'` (halang formula).
 */
import { ainsCsvCell } from "../analisis/ains-csv";
import { STATUS_MB_LABEL, isStatusMb } from "./enums";
import { urlBukaFotoBukti } from "./validation";

export type CsvJawapanBaris = {
  kodSekolah: string;
  namaSekolah: string;
  jenis: string;
  zon: string;
  bil: string;
  perkara: string;
  status: string;
  catatan: string;
  pautanBukti: string;
  fotoBukti: string[];
  namaPengisi: string;
  jawatanPengisi: string;
  tarikhHantar: string;
};

export function csvJawapanMb(baris: readonly CsvJawapanBaris[]): string {
  const rows: (string | number)[][] = [
    [
      "Kod sekolah",
      "Nama sekolah",
      "Jenis",
      "Zon (PKG)",
      "Bil",
      "Perkara",
      "Status",
      "Catatan",
      "Pautan bukti",
      "Gambar bukti",
      "Nama pengisi",
      "Jawatan pengisi",
      "Tarikh hantar",
    ],
  ];
  for (const b of baris) {
    rows.push([
      b.kodSekolah,
      b.namaSekolah,
      b.jenis,
      b.zon,
      b.bil,
      b.perkara,
      isStatusMb(b.status) ? STATUS_MB_LABEL[b.status] : b.status,
      b.catatan,
      b.pautanBukti,
      b.fotoBukti.map(urlBukaFotoBukti).join(" "),
      b.namaPengisi,
      b.jawatanPengisi,
      b.tarikhHantar,
    ]);
  }
  return `﻿${rows.map((r) => r.map(ainsCsvCell).join(",")).join("\r\n")}\r\n`;
}
