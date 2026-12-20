/**
 * Arkib statistik statik Laporan DPD (2025 & 2026) — diekstrak daripada Looker Studio
 * PPD Manjung pada 2026-12-20 (data 2024 diabaikan atas keputusan pengurusan).
 * Mulai 2027, laporan dihantar terus melalui NEXa dan dikira daripada PostgreSQL.
 */

export type DpdArchiveTeras = {
  kod: "TERAS 1" | "TERAS 2" | "TERAS 3" | "TERAS 4" | "TERAS 5" | "TERAS 6";
  program: number;
  kpiValue: number;
};

export type ArchiveSchoolRow = {
  code: string;
  name: string;
  jumlah: number;
};

export type DpdArchiveYear = {
  tahun: number;
  dikemaskiniPada: string;
  jumlahProgram: number;
  jumlahSekolahAktif: number;
  jumlahSekolahDaerah: number;
  /** 12 titik Jan–Dis. */
  bulanan: readonly number[];
  teras: readonly DpdArchiveTeras[];
  sekolah: readonly ArchiveSchoolRow[];
};

export const DPD_ARKIB: Readonly<Record<number, DpdArchiveYear>> = {
  2026: {
    tahun: 2026,
    dikemaskiniPada: "2026-12-20",
    jumlahProgram: 536,
    jumlahSekolahAktif: 65,
    jumlahSekolahDaerah: 102,
    bulanan: [47, 49, 68, 79, 52, 21, 86, 94, 13, 22, 5, 0],
    teras: [
      { kod: "TERAS 1", program: 182, kpiValue: 37563 },
      { kod: "TERAS 2", program: 205, kpiValue: 13162 },
      { kod: "TERAS 3", program: 25, kpiValue: 2125 },
      { kod: "TERAS 4", program: 41, kpiValue: 41 },
      { kod: "TERAS 5", program: 66, kpiValue: 66 },
      { kod: "TERAS 6", program: 17, kpiValue: 794 },
    ],
    sekolah: [
      {
        "code": "AEE1032",
        "name": "SMK RAJA SHAHRIMAN",
        "jumlah": 98
      },
      {
        "code": "AEE1026",
        "name": "SMK METHODIST (ACS)",
        "jumlah": 39
      },
      {
        "code": "ABC1063",
        "name": "SJKC KAMPUNG JERING",
        "jumlah": 37
      },
      {
        "code": "ABA1033",
        "name": "SK SERI SITIAWAN",
        "jumlah": 31
      },
      {
        "code": "ABA1021",
        "name": "SK DATO' ISHAK",
        "jumlah": 28
      },
      {
        "code": "ABD1087",
        "name": "SJKT LADANG SUNGAI WANGI",
        "jumlah": 26
      },
      {
        "code": "AEB1034",
        "name": "SMK AYER TAWAR",
        "jumlah": 21
      },
      {
        "code": "ABA1009",
        "name": "SK SUNGAI BATU",
        "jumlah": 20
      },
      {
        "code": "ABD1089",
        "name": "SJKT MUKIM PUNDUT",
        "jumlah": 17
      },
      {
        "code": "ABA1016",
        "name": "SK SITIAWAN",
        "jumlah": 14
      },
      {
        "code": "ABC1064",
        "name": "SJKC PEI MIN",
        "jumlah": 13
      },
      {
        "code": "ABC1069",
        "name": "SJKC TIT BIN",
        "jumlah": 13
      },
      {
        "code": "ABA1028",
        "name": "SK SERI MANJUNG",
        "jumlah": 12
      },
      {
        "code": "ABC1068",
        "name": "SJKC PEI MIN",
        "jumlah": 10
      },
      {
        "code": "ABC1057",
        "name": "SJKC PEKAN GURNEY",
        "jumlah": 9
      },
      {
        "code": "ABC1066",
        "name": "SJKC KHUEN HEAN",
        "jumlah": 9
      },
      {
        "code": "AEA1109",
        "name": "SMK SERI MANJUNG",
        "jumlah": 9
      },
      {
        "code": "ABA1001",
        "name": "SK DENDANG",
        "jumlah": 8
      },
      {
        "code": "ABA1003",
        "name": "SK KAMPUNG KOTA",
        "jumlah": 8
      },
      {
        "code": "AEA1114",
        "name": "SMK SERI SAMUDERA",
        "jumlah": 8
      },
      {
        "code": "AEB1036",
        "name": "SMK METHODIST AYER TAWAR",
        "jumlah": 6
      },
      {
        "code": "ABC1046",
        "name": "SJKC HWA LIAN 1",
        "jumlah": 5
      },
      {
        "code": "ABC1054",
        "name": "SJKC CHINESE NATIONAL",
        "jumlah": 5
      },
      {
        "code": "ABD1077",
        "name": "SJKT PENGKALAN BARU",
        "jumlah": 5
      },
      {
        "code": "AEE1038",
        "name": "SMK DATO' IDRIS",
        "jumlah": 5
      },
      {
        "code": "ABA1034",
        "name": "SK SERI BAYU",
        "jumlah": 4
      },
      {
        "code": "ABC1049",
        "name": "SJKC PING MIN",
        "jumlah": 4
      },
      {
        "code": "ABC1067",
        "name": "SJKC SUNGAI BATU",
        "jumlah": 4
      },
      {
        "code": "ABD1086",
        "name": "SJKT LADANG WALBROOK",
        "jumlah": 4
      },
      {
        "code": "ABA1006",
        "name": "SK AYER TAWAR",
        "jumlah": 3
      },
      {
        "code": "ABA1018",
        "name": "SK MUHAMMAD SAMAN",
        "jumlah": 3
      },
      {
        "code": "ABC1053",
        "name": "SJKC UK ING",
        "jumlah": 3
      },
      {
        "code": "ABC1055",
        "name": "SJKC UK DIH",
        "jumlah": 3
      },
      {
        "code": "ABC1056",
        "name": "SJKC CHIEN HUA",
        "jumlah": 3
      },
      {
        "code": "AEB1027",
        "name": "SMK CONVENT",
        "jumlah": 3
      },
      {
        "code": "AEB1031",
        "name": "SMK NAN HWA",
        "jumlah": 3
      },
      {
        "code": "AEE1030",
        "name": "SMK TOK PERDANA",
        "jumlah": 3
      },
      {
        "code": "ABA1005",
        "name": "SK CHANGKAT CHERMIN",
        "jumlah": 2
      },
      {
        "code": "ABA1010",
        "name": "SK LADANG HUNTLY",
        "jumlah": 2
      },
      {
        "code": "ABA1012",
        "name": "SK NAKHODA MUHAMMAD TAIB",
        "jumlah": 2
      },
      {
        "code": "ABA1019",
        "name": "SK BATU SEPULUH",
        "jumlah": 2
      },
      {
        "code": "ABA1025",
        "name": "SK KAMPUNG BAHARU",
        "jumlah": 2
      },
      {
        "code": "ABB1039",
        "name": "SK METHODIST (ACS)",
        "jumlah": 2
      },
      {
        "code": "ABB1041",
        "name": "SK METHODIST AYER TAWAR",
        "jumlah": 2
      },
      {
        "code": "ABB1043",
        "name": "SK SERI SERDANG",
        "jumlah": 2
      },
      {
        "code": "ABC1061",
        "name": "SJKC AYER TAWAR",
        "jumlah": 2
      },
      {
        "code": "ABC1062",
        "name": "SJKC MIN TE",
        "jumlah": 2
      },
      {
        "code": "ABC1071",
        "name": "SJKC YEN MIN",
        "jumlah": 2
      },
      {
        "code": "AEE1036",
        "name": "SMK AMBROSE",
        "jumlah": 2
      },
      {
        "code": "ABA1013",
        "name": "SK SUNGAI RAMAI",
        "jumlah": 1
      },
      {
        "code": "ABA1015",
        "name": "SK SERI SELAMAT",
        "jumlah": 1
      },
      {
        "code": "ABA1022",
        "name": "SK LUMUT",
        "jumlah": 1
      },
      {
        "code": "ABA1026",
        "name": "SK KAYAN",
        "jumlah": 1
      },
      {
        "code": "ABA1030",
        "name": "SK GUGUSAN LEKIR",
        "jumlah": 1
      },
      {
        "code": "ABA1035",
        "name": "SK SERI SAMUDERA",
        "jumlah": 1
      },
      {
        "code": "ABB1042",
        "name": "SK CONVENT",
        "jumlah": 1
      },
      {
        "code": "ABB1044",
        "name": "SK ST. FRANCIS",
        "jumlah": 1
      },
      {
        "code": "ABC1048",
        "name": "SJKC ENG LING",
        "jumlah": 1
      },
      {
        "code": "ABC1052",
        "name": "SJKC CHUNG CHENG",
        "jumlah": 1
      },
      {
        "code": "ABC1059",
        "name": "SJKC KOK MING",
        "jumlah": 1
      },
      {
        "code": "ABD1085",
        "name": "SJKT KAMPUNG COLUMBIA",
        "jumlah": 1
      },
      {
        "code": "ABD1092",
        "name": "SJKT AYER TAWAR",
        "jumlah": 1
      },
      {
        "code": "AEA1111",
        "name": "SMK PANGKALAN TLDM",
        "jumlah": 1
      },
      {
        "code": "AEA1113",
        "name": "SMK PANTAI REMIS",
        "jumlah": 1
      },
      {
        "code": "AEE1037",
        "name": "SMK PANGKOR",
        "jumlah": 1
      }
    ],
  },
  2025: {
    tahun: 2025,
    dikemaskiniPada: "2026-12-20",
    jumlahProgram: 557,
    jumlahSekolahAktif: 87,
    jumlahSekolahDaerah: 102,
    bulanan: [16, 50, 164, 89, 35, 25, 40, 46, 32, 29, 25, 6],
    teras: [
      { kod: "TERAS 1", program: 217, kpiValue: 29456 },
      { kod: "TERAS 2", program: 148, kpiValue: 9376 },
      { kod: "TERAS 3", program: 35, kpiValue: 1553 },
      { kod: "TERAS 4", program: 66, kpiValue: 66 },
      { kod: "TERAS 5", program: 57, kpiValue: 57 },
      { kod: "TERAS 6", program: 34, kpiValue: 376 },
    ],
    sekolah: [
      {
        "code": "AEE1032",
        "name": "SMK RAJA SHAHRIMAN",
        "jumlah": 68
      },
      {
        "code": "AEE1026",
        "name": "SMK METHODIST (ACS)",
        "jumlah": 62
      },
      {
        "code": "AEB1031",
        "name": "SMK NAN HWA",
        "jumlah": 34
      },
      {
        "code": "ABD1087",
        "name": "SJKT LADANG SUNGAI WANGI",
        "jumlah": 25
      },
      {
        "code": "ABA1029",
        "name": "SK PANTAI REMIS",
        "jumlah": 23
      },
      {
        "code": "ABA1033",
        "name": "SK SERI SITIAWAN",
        "jumlah": 23
      },
      {
        "code": "ABD1073",
        "name": "SJKT MAHA GANESA VIDDYASALAI",
        "jumlah": 21
      },
      {
        "code": "ABA1001",
        "name": "SK DENDANG",
        "jumlah": 12
      },
      {
        "code": "ABD1086",
        "name": "SJKT LADANG WALBROOK",
        "jumlah": 12
      },
      {
        "code": "AEB1036",
        "name": "SMK METHODIST AYER TAWAR",
        "jumlah": 11
      },
      {
        "code": "ABA1035",
        "name": "SK SERI SAMUDERA",
        "jumlah": 10
      },
      {
        "code": "ABC1069",
        "name": "SJKC TIT BIN",
        "jumlah": 10
      },
      {
        "code": "ABD1089",
        "name": "SJKT MUKIM PUNDUT",
        "jumlah": 9
      },
      {
        "code": "ABC1049",
        "name": "SJKC PING MIN",
        "jumlah": 8
      },
      {
        "code": "AEA1115",
        "name": "SMK CHANGKAT BERUAS",
        "jumlah": 8
      },
      {
        "code": "AEB1027",
        "name": "SMK CONVENT",
        "jumlah": 8
      },
      {
        "code": "ABA1009",
        "name": "SK SUNGAI BATU",
        "jumlah": 7
      },
      {
        "code": "ABA1028",
        "name": "SK SERI MANJUNG",
        "jumlah": 7
      },
      {
        "code": "ABC1046",
        "name": "SJKC HWA LIAN 1",
        "jumlah": 7
      },
      {
        "code": "ABC1063",
        "name": "SJKC KAMPUNG JERING",
        "jumlah": 7
      },
      {
        "code": "ABC1064",
        "name": "SJKC PEI MIN",
        "jumlah": 7
      },
      {
        "code": "AEA1109",
        "name": "SMK SERI MANJUNG",
        "jumlah": 7
      },
      {
        "code": "AEA1111",
        "name": "SMK PANGKALAN TLDM",
        "jumlah": 7
      },
      {
        "code": "ABC1066",
        "name": "SJKC KHUEN HEAN",
        "jumlah": 6
      },
      {
        "code": "ABD1077",
        "name": "SJKT PENGKALAN BARU",
        "jumlah": 6
      },
      {
        "code": "ABA1006",
        "name": "SK AYER TAWAR",
        "jumlah": 5
      },
      {
        "code": "ABA1014",
        "name": "SK SUNGAI WANGI",
        "jumlah": 5
      },
      {
        "code": "ABA1015",
        "name": "SK SERI SELAMAT",
        "jumlah": 5
      },
      {
        "code": "ABA1034",
        "name": "SK SERI BAYU",
        "jumlah": 5
      },
      {
        "code": "ABB1044",
        "name": "SK ST. FRANCIS",
        "jumlah": 5
      },
      {
        "code": "ABC1057",
        "name": "SJKC PEKAN GURNEY",
        "jumlah": 5
      },
      {
        "code": "ABC1061",
        "name": "SJKC AYER TAWAR",
        "jumlah": 5
      },
      {
        "code": "ABC1065",
        "name": "SJKC KAMPONG MERBAU",
        "jumlah": 5
      },
      {
        "code": "AEA1113",
        "name": "SMK PANTAI REMIS",
        "jumlah": 5
      },
      {
        "code": "AEB1034",
        "name": "SMK AYER TAWAR",
        "jumlah": 5
      },
      {
        "code": "ABC1055",
        "name": "SJKC UK DIH",
        "jumlah": 4
      },
      {
        "code": "ABC1070",
        "name": "SJKC PEI CHING",
        "jumlah": 4
      },
      {
        "code": "ABC1071",
        "name": "SJKC YEN MIN",
        "jumlah": 4
      },
      {
        "code": "ABA1005",
        "name": "SK CHANGKAT CHERMIN",
        "jumlah": 3
      },
      {
        "code": "ABA1013",
        "name": "SK SUNGAI RAMAI",
        "jumlah": 3
      },
      {
        "code": "ABA1018",
        "name": "SK MUHAMMAD SAMAN",
        "jumlah": 3
      },
      {
        "code": "ABA1032",
        "name": "SK KPG.DATO' SERI KAMARUDDIN",
        "jumlah": 3
      },
      {
        "code": "ABB1040",
        "name": "SK METHODIST (ACS) LUMUT",
        "jumlah": 3
      },
      {
        "code": "ABB1041",
        "name": "SK METHODIST AYER TAWAR",
        "jumlah": 3
      },
      {
        "code": "ABC1054",
        "name": "SJKC CHINESE NATIONAL",
        "jumlah": 3
      },
      {
        "code": "ABC1056",
        "name": "SJKC CHIEN HUA",
        "jumlah": 3
      },
      {
        "code": "ABC1058",
        "name": "SJKC SIMPANG LIMA",
        "jumlah": 3
      },
      {
        "code": "ABC1059",
        "name": "SJKC KOK MING",
        "jumlah": 3
      },
      {
        "code": "AEA1116",
        "name": "SMK KG.DATO' SERI KAMARUDDIN",
        "jumlah": 3
      },
      {
        "code": "AEE1037",
        "name": "SMK PANGKOR",
        "jumlah": 3
      },
      {
        "code": "ABA1004",
        "name": "SK GELONG GAJAH",
        "jumlah": 2
      },
      {
        "code": "ABA1016",
        "name": "SK SITIAWAN",
        "jumlah": 2
      },
      {
        "code": "ABA1021",
        "name": "SK DATO' ISHAK",
        "jumlah": 2
      },
      {
        "code": "ABA1022",
        "name": "SK LUMUT",
        "jumlah": 2
      },
      {
        "code": "ABA1023",
        "name": "SK SERI PANGKOR",
        "jumlah": 2
      },
      {
        "code": "ABA1025",
        "name": "SK KAMPUNG BAHARU",
        "jumlah": 2
      },
      {
        "code": "ABA1026",
        "name": "SK KAYAN",
        "jumlah": 2
      },
      {
        "code": "ABA1027",
        "name": "SK PANGKALAN TLDM",
        "jumlah": 2
      },
      {
        "code": "ABC1048",
        "name": "SJKC ENG LING",
        "jumlah": 2
      },
      {
        "code": "ABC1053",
        "name": "SJKC UK ING",
        "jumlah": 2
      },
      {
        "code": "ABC1062",
        "name": "SJKC MIN TE",
        "jumlah": 2
      },
      {
        "code": "ABC1067",
        "name": "SJKC SUNGAI BATU",
        "jumlah": 2
      },
      {
        "code": "ABD1079",
        "name": "SJKT LADANG SOGOMANA",
        "jumlah": 2
      },
      {
        "code": "ABD1085",
        "name": "SJKT KAMPUNG COLUMBIA",
        "jumlah": 2
      },
      {
        "code": "AEA1110",
        "name": "SMK AHMAD BOESTAMAM",
        "jumlah": 2
      },
      {
        "code": "AEA1114",
        "name": "SMK SERI SAMUDERA",
        "jumlah": 2
      },
      {
        "code": "AEE1036",
        "name": "SMK AMBROSE",
        "jumlah": 2
      },
      {
        "code": "ABA1002",
        "name": "SK BERUAS",
        "jumlah": 1
      },
      {
        "code": "ABA1003",
        "name": "SK KAMPUNG KOTA",
        "jumlah": 1
      },
      {
        "code": "ABA1007",
        "name": "SK PANCHOR",
        "jumlah": 1
      },
      {
        "code": "ABA1011",
        "name": "SK SEGARI",
        "jumlah": 1
      },
      {
        "code": "ABA1020",
        "name": "SK SUNGAI TIRAM",
        "jumlah": 1
      },
      {
        "code": "ABA1030",
        "name": "SK GUGUSAN LEKIR",
        "jumlah": 1
      },
      {
        "code": "ABA1031",
        "name": "SK PANGKALAN TLDM II",
        "jumlah": 1
      },
      {
        "code": "ABB1042",
        "name": "SK CONVENT",
        "jumlah": 1
      },
      {
        "code": "ABB1043",
        "name": "SK SERI SERDANG",
        "jumlah": 1
      },
      {
        "code": "ABB1045",
        "name": "SK GANGGA",
        "jumlah": 1
      },
      {
        "code": "ABC1051",
        "name": "SJKC KUR SENG",
        "jumlah": 1
      },
      {
        "code": "ABC1052",
        "name": "SJKC CHUNG CHENG",
        "jumlah": 1
      },
      {
        "code": "ABC1068",
        "name": "SJKC PEI MIN",
        "jumlah": 1
      },
      {
        "code": "ABD1075",
        "name": "SJKT PANGKOR",
        "jumlah": 1
      },
      {
        "code": "ABD1078",
        "name": "SJKT LADANG HUNTLY",
        "jumlah": 1
      },
      {
        "code": "ABD1082",
        "name": "SJKT LADANG AYER TAWAR",
        "jumlah": 1
      },
      {
        "code": "ABD1084",
        "name": "SJKT LADANG CASHWOOD",
        "jumlah": 1
      },
      {
        "code": "ABD1091",
        "name": "SJKT KAMPUNG KAYAN",
        "jumlah": 1
      },
      {
        "code": "AEA1112",
        "name": "SMK BATU SEPULUH",
        "jumlah": 1
      },
      {
        "code": "AEE1038",
        "name": "SMK DATO' IDRIS",
        "jumlah": 1
      }
    ],
  },
};

export const DPD_ARKIB_YEARS = Object.keys(DPD_ARKIB)
  .map(Number)
  .sort((a, b) => b - a);
