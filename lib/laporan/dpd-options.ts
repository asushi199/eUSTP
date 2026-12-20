/**
 * Pilihan rasmi Borang Laporan DPD (selaras instrumen Google Form PPD Manjung).
 * Semua teks UI dalam Bahasa Melayu; kod rasmi disimpan berasingan untuk statistik tepat.
 */

export const DPD_ZON_OPTIONS = [
  "PKG SITIAWAN",
  "PKG SERI MANJUNG",
  "PKG AYER TAWAR",
  "PKG PANTAI REMIS",
  "PKG BERUAS",
] as const;

export const DPD_LOKASI_OPTIONS = [
  "ATAS TALIAN",
  "KPM",
  "JPN",
  "PPD",
  "SEKOLAH",
  "LAIN-LAIN",
] as const;

export const DPD_JENIS_PROGRAM_OPTIONS = [
  "BENGKEL / KURSUS / KOLOKIUM / SEMINAR/ PEMBENTANGAN / DLL",
  "PERJUMPAAN PROFESIONAL",
  "JARINGAN DAN JALINAN",
  "DIALOG PRESTASI",
  "PERTANDINGAN",
  "AMALAN TERBAIK",
  "KHIDMAT BANTU",
  "MESYUARAT",
  "TAKLIMAT",
] as const;

export type DpdKpiKind = "murid" | "guru" | "pentadbir" | "inisiatif" | "swasta";

export type DpdInisiatifOption = {
  kod: string;
  label: string;
};

export type DpdStrategiOption = {
  kod: string;
  label: string;
  inisiatif: DpdInisiatifOption[];
};

export type DpdTerasOption = {
  kod: `TERAS ${1 | 2 | 3 | 4 | 5 | 6}`;
  shortLabel: string;
  tajuk: string;
  fullLabel: string;
  kpiKind: DpdKpiKind;
  kpiLabel: string;
  kpiUnit: string;
  strategi: DpdStrategiOption[];
};

export const DPD_TERAS_TREE: DpdTerasOption[] = [
  {
    kod: "TERAS 1",
    shortLabel: "Teras 1",
    tajuk: "Murid Fasih Digital",
    fullLabel: "Teras 1: Murid Fasih Digital",
    kpiKind: "murid",
    kpiLabel: "Bil. Murid",
    kpiUnit: "murid",
    strategi: [
      {
        kod: "1.3",
        label:
          "1.3 Membudayakan penggunaan teknologi digital secara bersepadu, kreatif, inovatif dan beretika dalam pembelajaran berpusatkan murid.",
        inisiatif: [
          {
            kod: "1.3.1",
            label:
              "1.3.1 Memperkukuh pemahaman murid melalui pendekatan pembelajaran mendalam.",
          },
          {
            kod: "1.3.2",
            label:
              "1.3.2 Menerapkan dan mengamalkan penggunaan teknologi digital secara beretika dalam kalangan murid.",
          },
        ],
      },
      {
        kod: "1.4",
        label:
          "1.4 Memupuk potensi dan bakat murid dalam teknologi digital melalui aktiviti kokurikulum.",
        inisiatif: [
          {
            kod: "1.4.1",
            label:
              "1.4.1 Meningkatkan pelibatan murid dalam aktiviti kokurikulum berteraskan digital dengan memasukkan elemen keusahawanan.",
          },
        ],
      },
    ],
  },
  {
    kod: "TERAS 2",
    shortLabel: "Teras 2",
    tajuk: "Pendidik Kompeten Digital",
    fullLabel: "Teras 2: Pendidik Kompeten Digital",
    kpiKind: "guru",
    kpiLabel: "Bil. Pendidik",
    kpiUnit: "pendidik",
    strategi: [
      {
        kod: "2.2",
        label: "2.2 Meningkatkan tahap kompetensi pendidik secara berterusan.",
        inisiatif: [
          {
            kod: "2.2.1",
            label: "2.2.1 Melaksanakan program latihan peningkatan kompetensi digital pendidik.",
          },
        ],
      },
      {
        kod: "2.3",
        label: "2.3 Mengupayakan pendidik sebagai jauhari pendidikan digital.",
        inisiatif: [
          {
            kod: "2.3.1",
            label: "2.3.1 Mewujudkan pasukan jauhari pendidikan digital.",
          },
        ],
      },
      {
        kod: "2.4",
        label:
          "2.4 Membudayakan pengetahuan, kreativiti dan inovasi pendidikan digital secara menyeluruh.",
        inisiatif: [
          {
            kod: "2.4.1",
            label:
              "2.4.1 Menerapkan budaya kreativiti dan inovasi pendidikan digital secara menyeluruh.",
          },
        ],
      },
    ],
  },
  {
    kod: "TERAS 3",
    shortLabel: "Teras 3",
    tajuk: "Budaya Kepimpinan Digital Berwawasan",
    fullLabel: "Teras 3: Budaya Kepimpinan Digital Berwawasan",
    kpiKind: "pentadbir",
    kpiLabel: "Bil. Pemimpin",
    kpiUnit: "pemimpin",
    strategi: [
      {
        kod: "3.1",
        label: "3.1 Memperkasakan kompetensi digital pemimpin pendidikan.",
        inisiatif: [
          {
            kod: "3.1.2",
            label: "3.1.2 Melaksanakan latihan digital kepada pemimpin pendidikan.",
          },
        ],
      },
      {
        kod: "3.2",
        label: "3.2 Membudayakan perubahan kepemimpinan pendidikan digital.",
        inisiatif: [
          {
            kod: "3.2.1",
            label: "3.2.1 Melaksanakan pengurusan perubahan kepada pemimpin pendidikan.",
          },
          {
            kod: "3.2.2",
            label: "3.2.2 Melaksanakan pementoran kepada pemimpin pendidikan.",
          },
        ],
      },
    ],
  },
  {
    kod: "TERAS 4",
    shortLabel: "Teras 4",
    tajuk: "Pengupayaan Infrastruktur dan Infostruktur",
    fullLabel: "Teras 4: Pengupayaan Infrastruktur dan Infostruktur",
    kpiKind: "inisiatif",
    kpiLabel: "Bil. Inisiatif",
    kpiUnit: "inisiatif",
    strategi: [
      {
        kod: "4.1",
        label:
          "4.1 Menyediakan infrastruktur digital yang tangkas dan dinamik di semua institusi KPM.",
        inisiatif: [
          {
            kod: "4.1.2",
            label: "4.1.2 Menaik taraf Rangkaian Kawasan Setempat (LAN) di Sekolah",
          },
          {
            kod: "4.1.3",
            label: "4.1.3 Meningkatkan penerimagunaan teknologi digital di Sekolah",
          },
          {
            kod: "4.1.4",
            label: "4.1.4 Meningkatkan penggunaan perkhidmatan pengkomputeran awan.",
          },
          {
            kod: "4.1.5",
            label:
              "4.1.5 Mengupayakan Perisian sebagai Perkhidmatan (Software as a service, SaaS) sebagai perkhidmatan berpusat.",
          },
        ],
      },
      {
        kod: "4.2",
        label:
          "4.2 Menyediakan akses kepada peranti digital dan khidmat sokongan bagi murid dan pendidik.",
        inisiatif: [
          {
            kod: "4.2.1",
            label:
              "4.2.1 Menyediakan akses kepada peranti digital untuk setiap murid melalui pelbagai mekanisme.",
          },
        ],
      },
      {
        kod: "4.3",
        label: "4.3 Memanfaatkan teknologi digital dalam perkhidmatan KPM",
        inisiatif: [
          {
            kod: "4.3.1",
            label:
              "4.3.1 Menyediakan perkhidmatan utama KPM yang bersepadu, tak berkelim (seamless) dan selamat.",
          },
          {
            kod: "4.3.2",
            label:
              "4.3.2 Meningkatkan penggunaan teknologi digital dalam perkhidmatan guna sama dan sokongan KPM.",
          },
        ],
      },
      {
        kod: "4.4",
        label:
          "4.4 Memanfaatkan data untuk menambah baik perkhidmatan KPM dan pengalaman pengguna.",
        inisiatif: [
          {
            kod: "4.4.2",
            label: "4.4.2 Mewujudkan gudang data yang memusatkan semua data sekolah.",
          },
        ],
      },
    ],
  },
  {
    kod: "TERAS 5",
    shortLabel: "Teras 5",
    tajuk: "Kandungan Digital Berkualiti",
    fullLabel: "Teras 5: Kandungan Digital Berkualiti",
    kpiKind: "inisiatif",
    kpiLabel: "Bil. Inisiatif",
    kpiUnit: "inisiatif",
    strategi: [
      {
        kod: "5.2",
        label: "5.2 Memperkasakan sumber pendidikan digital.",
        inisiatif: [
          {
            kod: "5.2.2",
            label: "5.2.2 Meningkatkan kandungan digital dalam pelbagai format.",
          },
          {
            kod: "5.2.3",
            label: "5.2.3 Membangunkan sumber pendidikan berpusat secara terancang.",
          },
        ],
      },
    ],
  },
  {
    kod: "TERAS 6",
    shortLabel: "Teras 6",
    tajuk: "Rakan Strategik yang Komited",
    fullLabel: "Teras 6: Rakan Strategik yang Komited",
    kpiKind: "swasta",
    kpiLabel: "Bil. Warga Swasta",
    kpiUnit: "warga swasta",
    strategi: [
      {
        kod: "6.1",
        label:
          "6.1 Memperkukuh kerjasama strategik dengan ibu bapa, komuniti, NGO, GLC, sektor awam dan sektor swasta dalam pendidikan digital.",
        inisiatif: [
          {
            kod: "6.1.1",
            label:
              "6.1.1 Memudah cara kerjasama dengan ibu bapa, komuniti, NGO, GLC, sektor awam dan sektor swasta bagi pelaksanaan pendidikan digital.",
          },
        ],
      },
      {
        kod: "6.2",
        label:
          "6.2 Memanfaatkan jalinan dan jaringan kerjasama dengan ibu bapa, komuniti, NGO, GLC, sektor awam dan sektor swasta dalam pendidikan digital.",
        inisiatif: [
          {
            kod: "6.2.2",
            label:
              "6.2.2 Meningkatkan kerjasama dengan ibu bapa, komuniti, NGO, GLC, sektor awam dan sektor swasta termasuk aktiviti runding cara, RDCI, pemindahan teknologi digital dan keusahawanan digital.",
          },
        ],
      },
    ],
  },
];

export const DPD_TERAS_KOD_LIST = DPD_TERAS_TREE.map((t) => t.kod);
export const DPD_TOTAL_SEKOLAH = 102;
export const DPD_PELAPOR_JAWATAN = "GPICT";

export function getDpdTerasByKod(kod: string): DpdTerasOption | undefined {
  return DPD_TERAS_TREE.find((t) => t.kod === kod);
}

export function resolveDpdSelection(
  terasKod: string,
  strategiKod: string,
  inisiatifKod: string,
): { teras: DpdTerasOption; strategi: DpdStrategiOption; inisiatif: DpdInisiatifOption } | null {
  const teras = getDpdTerasByKod(terasKod);
  if (!teras) return null;
  const strategi = teras.strategi.find((s) => s.kod === strategiKod);
  if (!strategi) return null;
  const inisiatif = strategi.inisiatif.find((i) => i.kod === inisiatifKod);
  if (!inisiatif) return null;
  return { teras, strategi, inisiatif };
}

/** Normalise label zon PKG daripada jadual schools kepada nilai rasmi. */
export function normalizeZonCoe(zone: string): string {
  const up = zone.trim().toUpperCase();
  if (!up) return "";
  if (up.startsWith("PKG ")) return up;
  if (up === "MANJUNG") return "PKG SERI MANJUNG";
  return `PKG ${up}`;
}

export function formatTarikhMs(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
