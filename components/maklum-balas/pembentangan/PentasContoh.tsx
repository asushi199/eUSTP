"use client";

import { useState } from "react";
import { STATUS_MB } from "@/lib/maklum-balas/enums";
import type { DataPentas, ItemPembentangan } from "@/lib/maklum-balas/pembentangan";
import Pentas, { type SumberPentas } from "./Pentas";

const SEKTOR: [string, number][] = [
  ["SEKTOR PERANCANGAN", 6],
  ["SEKTOR PENGURUSAN SEKOLAH", 15],
  ["SEKTOR PEMBANGUNAN MURID", 2],
  ["SEKTOR PENTAKSIRAN DAN PEPERIKSAAN", 3],
  ["SEKTOR PENGURUSAN", 6],
];
const TAJUK = [
  "Contoh tajuk perkara yang sederhana panjang bagi semakan reka letak",
  "Tajuk pendek",
  "Contoh tajuk perkara yang sangat panjang supaya baris senarai perlu dipotong pada hujungnya dengan tiga titik",
  "Pengurusan contoh dan pelupusan data ujian",
];

/** Data sintetik: `n` perkara, 102 sekolah, `hantar` sekolah telah menghantar. */
function binaContoh(n: number, hantar: number, berstruktur: boolean): DataPentas {
  const jumlahSektor = SEKTOR.reduce((a, [, b]) => a + b, 0);
  const sektorBagi = (i: number) => {
    let had = 0;
    for (const [nama, bil] of SEKTOR) {
      had += (bil / jumlahSektor) * Math.max(n, 1);
      if (i < Math.round(had)) return nama;
    }
    return SEKTOR[SEKTOR.length - 1]![0];
  };
  const perkara = Array.from({ length: n }, (_, i) => {
    const isi = Array.from(
      { length: i % 5 === 4 ? 18 : 1 + (i % 4) },
      (_, j) => `• Butiran contoh ${j + 1}: teks sintetik untuk menguji panjang isi perkara ini.`,
    ).join("\r\n");
    const tajuk = TAJUK[i % TAJUK.length]!;
    return {
      id: `p${i + 1}`,
      para: String(i + 1),
      mukaSurat: "",
      perkara: berstruktur ? `[${sektorBagi(i)}]\r\n${tajuk}\r\n${isi}` : `${tajuk}. ${isi.replace(/\r\n/g, " ")}`,
      tindakan: i % 6 === 5 ? "Tindakan contoh yang panjang untuk semakan. ".repeat(5) : "Semua sekolah",
      sasaran: "SEMUA",
      sekolahKhusus: [],
      aktif: true,
      sort: i + 1,
    };
  });
  const sekolah = Array.from({ length: 102 }, (_, i) => ({
    code: `${i < 80 ? "ABA" : "AEA"}${String(i + 1).padStart(4, "0")}`,
    name: `${i < 80 ? "SK" : "SMK"} CONTOH NOMBOR ${i + 1}`,
  }));
  const maklumBalas = sekolah.slice(0, hantar).map((s) => ({
    id: `mb-${s.code}`,
    schoolCode: s.code,
    namaPengisi: "Pengisi Contoh",
    jawatanPengisi: "Guru Besar",
    tarikhHantar: "2026-12-20T02:00:00.000Z",
  }));
  const items: ItemPembentangan[] = maklumBalas.flatMap((m, a) =>
    perkara.map((p, b) => ({
      id: `${m.id}-${p.id}`,
      maklumBalasId: m.id,
      perkaraId: p.id,
      status: STATUS_MB[[0, 0, 0, 1, 1, 2, 3][(a * 3 + b * 5 + ((a * b) % 4)) % 7]!]!,
      catatan: "Catatan contoh bagi semakan reka letak.",
      pautanBukti: "",
      dipilih: false,
    })),
  );
  return {
    borang: { tajuk: "Borang Contoh", sektor: "Sektor Contoh", pegawai: "Pegawai Contoh", tarikhTutup: "" },
    perkara,
    sekolah,
    maklumBalas,
    items,
    dimuatPada: new Date().toISOString(),
  };
}

export default function PentasContoh({ n, hantar, berstruktur }: { n: number; hantar: number; berstruktur: boolean }) {
  const [data] = useState(() => binaContoh(n, hantar, berstruktur));
  const [sumber] = useState<SumberPentas>(() => ({
    versi: async () => ({ ok: true, versi: { utama: "contoh" } }),
    penuh: async () => ({ ok: true, data }),
    sorotan: async () => ({ ok: true }),
  }));
  return (
    <Pentas
      mod={{ jenis: "admin", id: "contoh" }}
      idCache={`contoh-${n}-${hantar}-${berstruktur}`}
      awal={data}
      sumber={sumber}
      keluarHref="/"
    />
  );
}
