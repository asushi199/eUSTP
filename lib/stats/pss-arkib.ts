/**
 * Arkib statistik statik Laporan PSS (2026) — diekstrak daripada Looker Studio
 * PPD Manjung pada 2026-12-20 (PSS tiada data 2025).
 * Mulai 2027, laporan dihantar terus melalui NEXa dan dikira daripada PostgreSQL.
 */

import type { ArchiveSchoolRow } from "./dpd-arkib";

export type PssArchiveDimensi = {
  kod: "PROGRAM GALAKAN MEMBACA" | "PENGURUSAN" | "LITERASI MAKLUMAT" | "TV PSS";
  jumlah: number;
};

export type PssArchiveYear = {
  tahun: number;
  dikemaskiniPada: string;
  jumlahLaporan: number;
  jumlahSekolahAktif: number;
  jumlahSekolahDaerah: number;
  /** 12 titik Jan–Dis. */
  bulanan: readonly number[];
  dimensi: readonly PssArchiveDimensi[];
  sekolah: readonly ArchiveSchoolRow[];
};

export const PSS_ARKIB: Readonly<Record<number, PssArchiveYear>> = {
  2026: {
    tahun: 2026,
    dikemaskiniPada: "2026-12-20",
    jumlahLaporan: 118,
    jumlahSekolahAktif: 80,
    jumlahSekolahDaerah: 102,
    bulanan: [4, 2, 0, 100, 1, 4, 6, 1, 0, 0, 0, 0],
    dimensi: [
      { kod: "PROGRAM GALAKAN MEMBACA", jumlah: 106 },
      { kod: "PENGURUSAN", jumlah: 7 },
      { kod: "LITERASI MAKLUMAT", jumlah: 3 },
      { kod: "TV PSS", jumlah: 2 },
    ],
    sekolah: [
      {
        "code": "ABA1002",
        "name": "SEKOLAH KEBANGSAAN BERUAS",
        "jumlah": 15
      },
      {
        "code": "ABA1031",
        "name": "SK PANGKALAN TLDM II",
        "jumlah": 5
      },
      {
        "code": "AEA1112",
        "name": "SEKOLAH MENENGAH KEBANGSAAN BATU SEPULUH",
        "jumlah": 5
      },
      {
        "code": "ABC1065",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) KAMPONG MERBAU",
        "jumlah": 3
      },
      {
        "code": "ABA1006",
        "name": "SEKOLAH KEBANGSAAN AYER TAWAR",
        "jumlah": 2
      },
      {
        "code": "ABA1009",
        "name": "SEKOLAH KEBANGSAAN SUNGAI BATU",
        "jumlah": 2
      },
      {
        "code": "ABA1010",
        "name": "SEKOLAH KEBANGSAAN LADANG HUNTLY",
        "jumlah": 2
      },
      {
        "code": "ABA1013",
        "name": "SEKOLAH KEBANGSAAN SUNGAI RAMAI",
        "jumlah": 2
      },
      {
        "code": "ABA1019",
        "name": "SEKOLAH KEBANGSAAN BATU SEPULUH",
        "jumlah": 2
      },
      {
        "code": "ABA1021",
        "name": "SEKOLAH KEBANGSAAN DATO' ISHAK",
        "jumlah": 2
      },
      {
        "code": "ABA1023",
        "name": "SEKOLAH KEBANGSAAN SERI PANGKOR",
        "jumlah": 2
      },
      {
        "code": "ABA1027",
        "name": "SEKOLAH KEBANGSAAN PANGKALAN TLDM",
        "jumlah": 2
      },
      {
        "code": "ABC1046",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) HWA LIAN (1)",
        "jumlah": 2
      },
      {
        "code": "ABC1049",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) PING MIN",
        "jumlah": 2
      },
      {
        "code": "ABC1069",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) TIT BIN",
        "jumlah": 2
      },
      {
        "code": "AEB1031",
        "name": "SEKOLAH MENENGAH KEBANGSAAN NAN HWA",
        "jumlah": 2
      },
      {
        "code": "AEE1038",
        "name": "SEKOLAH MENENGAH KEBANGSAAN DATO' IDRIS",
        "jumlah": 2
      },
      {
        "code": "AFT1001",
        "name": "MAAHAD ISLAHIAH ADDINIAH",
        "jumlah": 2
      },
      {
        "code": "ABA1001",
        "name": "SEKOLAH KEBANGSAAN DENDANG",
        "jumlah": 1
      },
      {
        "code": "ABA1003",
        "name": "SEKOLAH KEBANGSAAN KAMPUNG KOTA",
        "jumlah": 1
      },
      {
        "code": "ABA1004",
        "name": "SEKOLAH KEBANGSAAN GELONG GAJAH",
        "jumlah": 1
      },
      {
        "code": "ABA1005",
        "name": "SEKOLAH KEBANGSAAN CHANGKAT CHERMIN",
        "jumlah": 1
      },
      {
        "code": "ABA1007",
        "name": "SEKOLAH KEBANGSAAN PANCHOR",
        "jumlah": 1
      },
      {
        "code": "ABA1008",
        "name": "SEKOLAH KEBANGSAAN PENGKALAN BAHARU",
        "jumlah": 1
      },
      {
        "code": "ABA1011",
        "name": "SEKOLAH KEBANGSAAN SEGARI",
        "jumlah": 1
      },
      {
        "code": "ABA1014",
        "name": "SEKOLAH KEBANGSAAN SUNGAI WANGI",
        "jumlah": 1
      },
      {
        "code": "ABA1015",
        "name": "SEKOLAH KEBANGSAAN SERI SELAMAT",
        "jumlah": 1
      },
      {
        "code": "ABA1016",
        "name": "SEKOLAH KEBANGSAAN SITIAWAN",
        "jumlah": 1
      },
      {
        "code": "ABA1017",
        "name": "SEKOLAH KEBANGSAAN LEKIR",
        "jumlah": 1
      },
      {
        "code": "ABA1020",
        "name": "SEKOLAH KEBANGSAAN SUNGAI TIRAM",
        "jumlah": 1
      },
      {
        "code": "ABA1022",
        "name": "SEKOLAH KEBANGSAAN LUMUT",
        "jumlah": 1
      },
      {
        "code": "ABA1025",
        "name": "SEKOLAH KEBANGSAAN KAMPUNG BAHARU",
        "jumlah": 1
      },
      {
        "code": "ABA1026",
        "name": "SEKOLAH KEBANGSAAN KAYAN",
        "jumlah": 1
      },
      {
        "code": "ABA1028",
        "name": "SEKOLAH KEBANGSAAN SERI MANJUNG",
        "jumlah": 1
      },
      {
        "code": "ABA1029",
        "name": "SEKOLAH KEBANGSAAN PANTAI REMIS",
        "jumlah": 1
      },
      {
        "code": "ABA1030",
        "name": "SEKOLAH KEBANGSAAN GUGUSAN LEKIR",
        "jumlah": 1
      },
      {
        "code": "ABA1034",
        "name": "SEKOLAH KEBANGSAAN SERI BAYU",
        "jumlah": 1
      },
      {
        "code": "ABA1035",
        "name": "SEKOLAH KEBANGSAAN SERI SAMUDERA",
        "jumlah": 1
      },
      {
        "code": "ABB1039",
        "name": "SEKOLAH KEBANGSAAN METHODIST (ACS)",
        "jumlah": 1
      },
      {
        "code": "ABB1040",
        "name": "SEKOLAH KEBANGSAAN METHODIST (ACS)",
        "jumlah": 1
      },
      {
        "code": "ABB1041",
        "name": "SEKOLAH KEBANGSAAN METHODIST",
        "jumlah": 1
      },
      {
        "code": "ABB1042",
        "name": "SEKOLAH KEBANGSAAN CONVENT",
        "jumlah": 1
      },
      {
        "code": "ABB1044",
        "name": "SEKOLAH KEBANGSAAN ST. FRANCIS",
        "jumlah": 1
      },
      {
        "code": "ABB1045",
        "name": "SEKOLAH KEBANGSAAN GANGGA",
        "jumlah": 1
      },
      {
        "code": "ABC1047",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) HWA LIAN (2)",
        "jumlah": 1
      },
      {
        "code": "ABC1048",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) ENG LING",
        "jumlah": 1
      },
      {
        "code": "ABC1051",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) KUR SENG",
        "jumlah": 1
      },
      {
        "code": "ABC1052",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) CHUNG CHENG",
        "jumlah": 1
      },
      {
        "code": "ABC1053",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) UK ING",
        "jumlah": 1
      },
      {
        "code": "ABC1054",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) CHINESE NATIONAL",
        "jumlah": 1
      },
      {
        "code": "ABC1055",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) UK DIH",
        "jumlah": 1
      },
      {
        "code": "ABC1056",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) CHIEN HUA",
        "jumlah": 1
      },
      {
        "code": "ABC1057",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) PEKAN GURNEY",
        "jumlah": 1
      },
      {
        "code": "ABC1058",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) SIMPANG LIMA",
        "jumlah": 1
      },
      {
        "code": "ABC1059",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) KOK MING",
        "jumlah": 1
      },
      {
        "code": "ABC1062",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) MIN TE",
        "jumlah": 1
      },
      {
        "code": "ABC1063",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) KAMPUNG JERING",
        "jumlah": 1
      },
      {
        "code": "ABC1064",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) PEI MIN",
        "jumlah": 1
      },
      {
        "code": "ABC1066",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) KHUEN HEAN",
        "jumlah": 1
      },
      {
        "code": "ABC1067",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) SUNGAI BATU",
        "jumlah": 1
      },
      {
        "code": "ABC1068",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) PEI MIN",
        "jumlah": 1
      },
      {
        "code": "ABC1071",
        "name": "SEKOLAH JENIS KEBANGSAAN (CINA) YEN MIN",
        "jumlah": 1
      },
      {
        "code": "ABD1083",
        "name": "SEKOLAH JENIS KEBANGSAAN (TAMIL) KAMPONG TUN SAMBANTHAN",
        "jumlah": 1
      },
      {
        "code": "ABD1084",
        "name": "SEKOLAH JENIS KEBANGSAAN (TAMIL) LADANG CASHWOOD",
        "jumlah": 1
      },
      {
        "code": "ABD1085",
        "name": "SEKOLAH JENIS KEBANGSAAN (TAMIL) KAMPUNG COLUMBIA",
        "jumlah": 1
      },
      {
        "code": "ABD1087",
        "name": "SEKOLAH JENIS KEBANGSAAN (TAMIL) LADANG SG WANGI II",
        "jumlah": 1
      },
      {
        "code": "ABD1089",
        "name": "SEKOLAH JENIS KEBANGSAAN (TAMIL) MUKIM PUNDUT",
        "jumlah": 1
      },
      {
        "code": "ABD1091",
        "name": "SEKOLAH JENIS KEBANGSAAN (TAMIL) KAMPUNG KAYAN",
        "jumlah": 1
      },
      {
        "code": "AEA1110",
        "name": "SEKOLAH MENENGAH KEBANGSAAN AHMAD BOESTAMAM",
        "jumlah": 1
      },
      {
        "code": "AEA1111",
        "name": "SEKOLAH MENENGAH KEBANGSAAN PANGKALAN TLDM",
        "jumlah": 1
      },
      {
        "code": "AEA1113",
        "name": "SEKOLAH MENENGAH KEBANGSAAN PANTAI REMIS",
        "jumlah": 1
      },
      {
        "code": "AEA1114",
        "name": "SEKOLAH MENENGAH KEBANGSAAN SERI SAMUDERA",
        "jumlah": 1
      },
      {
        "code": "AEA1115",
        "name": "SEKOLAH MENENGAH KEBANGSAAN CHANGKAT BERUAS",
        "jumlah": 1
      },
      {
        "code": "AEA1116",
        "name": "SEKOLAH MENENGAH KEBANGSAAN KG. DATO' SERI KAMARUDDIN",
        "jumlah": 1
      },
      {
        "code": "AEB1027",
        "name": "SEKOLAH MENENGAH KEBANGSAAN CONVENT",
        "jumlah": 1
      },
      {
        "code": "AEB1033",
        "name": "SEKOLAH MENENGAH KEBANGSAAN DINDINGS",
        "jumlah": 1
      },
      {
        "code": "AEB1034",
        "name": "SEKOLAH MENENGAH KEBANGSAAN AYER TAWAR",
        "jumlah": 1
      },
      {
        "code": "AEB1036",
        "name": "SEKOLAH MENENGAH KEBANGSAAN METHODIST",
        "jumlah": 1
      },
      {
        "code": "AEE1026",
        "name": "SEKOLAH MENENGAH KEBANGSAAN METHODIST (ACS)",
        "jumlah": 1
      },
      {
        "code": "AEE1030",
        "name": "SEKOLAH MENENGAH KEBANGSAAN TOK PERDANA",
        "jumlah": 1
      }
    ],
  },
};

export const PSS_ARKIB_YEARS = Object.keys(PSS_ARKIB)
  .map(Number)
  .sort((a, b) => b - a);
