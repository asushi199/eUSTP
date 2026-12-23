import type { UserPeranan } from "@/lib/roles";

/**
 * Logik tulen Takwim USTP (tiada DB). Semua tarikh dalam klien ialah masa dinding Malaysia
 * "yyyy-MM-ddTHH:mm" supaya kiraan tidak bergantung pada zon waktu pelayar.
 */

export const FOKUS = [
  { kod: "PENGURUSAN", label: "Pengurusan USTP", ringkas: "Pengurusan", warna: "#0E7490" },
  { kod: "UPBP", label: "Pembangunan Bahan Pembelajaran (UPBP)", ringkas: "UPBP", warna: "#B45309" },
  { kod: "UPTP", label: "Pengintegrasian Teknologi Pendidikan (UPTP)", ringkas: "UPTP", warna: "#15803D" },
  { kod: "UPSP", label: "Pengurusan Sumber Pendidikan (UPSP)", ringkas: "UPSP", warna: "#BE185D" },
  { kod: "KIP", label: "Khidmat Pengurusan", ringkas: "Khidmat Pengurusan", warna: "#475569" },
  { kod: "KHIDMAT_BANTU", label: "Khidmat Bantu", ringkas: "Khidmat Bantu", warna: "#0F766E" },
  { kod: "PERTANDINGAN", label: "Pertandingan", ringkas: "Pertandingan", warna: "#6D28D9" },
] as const;
export type KodFokus = (typeof FOKUS)[number]["kod"];
export const KOD_FOKUS = FOKUS.map((f) => f.kod) as [KodFokus, ...KodFokus[]];

export function fokusOleh(kod: string) {
  return FOKUS.find((f) => f.kod === kod) ?? FOKUS[0];
}

export const PERINGKAT = ["DAERAH", "NEGERI", "KEBANGSAAN"] as const;
export type Peringkat = (typeof PERINGKAT)[number];
export const LABEL_PERINGKAT: Record<Peringkat, string> = {
  DAERAH: "Daerah",
  NEGERI: "Negeri",
  KEBANGSAAN: "Kebangsaan",
};

export const BULAN = [
  "Januari", "Februari", "Mac", "April", "Mei", "Jun",
  "Julai", "Ogos", "September", "Oktober", "November", "Disember",
];
export const BULAN_RINGKAS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

export type StatusSentra = "TIADA" | "MENUNGGU" | "SIAP" | "GAGAL";

export type SesiTakwim = {
  id: number;
  jenis: "TARIKH" | "TEMPOH";
  mula: string;
  tamat: string;
  catatan: string;
  sentraStatus: StatusSentra;
  sentraRalat: string | null;
};

export type AktivitiTakwim = {
  id: number;
  fokus: KodFokus;
  peringkat: Peringkat;
  aktiviti: string;
  sasaran: string;
  lokasi: string;
  pelaksana: string;
  perluPpd: boolean;
  skop: "sektor" | "ppd";
  kategori: "rancangan" | "tambahan";
  bolehUrus: boolean;
  sesi: SesiTakwim[];
};

/** Admin/Pegawai urus semua; Pentadbir PKG hanya aktiviti yang ditambah sendiri. */
export function bolehUrusTakwim(
  user: { id: number; peranan: UserPeranan },
  createdByUserId: number | null,
): boolean {
  if (user.peranan === "Admin" || user.peranan === "Pegawai") return true;
  return createdByUserId != null && createdByUserId === user.id;
}

/** Skop "Seluruh PPD" hanya boleh ditukar oleh Admin; null = tidak dibenarkan. */
export function skopAkhir(
  peranan: UserPeranan,
  diminta: "sektor" | "ppd",
  semasa: "sektor" | "ppd" = "sektor",
): "sektor" | "ppd" | null {
  if (diminta === semasa || peranan === "Admin") return diminta;
  return null;
}

/** Tajuk yang dihantar ke Sentra: satu rekod Sentra bagi setiap sesi. */
export function tajukSentra(aktiviti: string, catatan: string): string {
  return catatan ? `${aktiviti} (${catatan})` : aktiviti;
}

/* ------------------------------ Tarikh ------------------------------ */

const utc = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const duaDigit = (n: number) => String(n).padStart(2, "0");

export function bilHari(mula: string, tamat: string): number {
  return Math.round((utc(tamat) - utc(mula)) / 86_400_000) + 1;
}
export function hariDalamTahun(tahun: number): number {
  return bilHari(`${tahun}-01-01`, `${tahun}-12-31`);
}
export function hariDalamBulan(tahun: number, bulan: number): number {
  return new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
}
/** Indeks hari dalam tahun (1 Jan = 0). */
export function indeksHari(tahun: number, iso: string): number {
  return bilHari(`${tahun}-01-01`, iso) - 1;
}
export function namaHari(iso: string): string {
  return HARI[new Date(utc(iso)).getUTCDay()];
}
export function labelTarikh(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${BULAN_RINGKAS[Number(iso.slice(5, 7)) - 1]}`;
}
export function labelJulat(mula: string, tamat: string): string {
  if (mula.slice(0, 10) === tamat.slice(0, 10)) return labelTarikh(mula);
  if (mula.slice(0, 7) === tamat.slice(0, 7)) return `${Number(mula.slice(8, 10))}–${labelTarikh(tamat)}`;
  return `${labelTarikh(mula)} – ${labelTarikh(tamat)}`;
}

export function labelMasa(s: Pick<SesiTakwim, "mula" | "tamat">): string {
  const hari = bilHari(s.mula, s.tamat);
  if (hari > 1) return `${hari} hari`;
  const a = s.mula.slice(11, 16);
  const b = s.tamat.slice(11, 16);
  if (a === "08:00" && (b === "17:00" || b === "23:59")) return "Sepanjang hari";
  return a;
}

/** Minggu bulan (M1…M6): M1 = 1 hb hingga Ahad pertama, kemudian Isnin–Ahad — sama seperti Sentra & lampiran takwim. */
export function mingguBulan(tahun: number, bulan: number): { no: number; mula: number; tamat: number }[] {
  const akhir = hariDalamBulan(tahun, bulan);
  const hari1 = new Date(Date.UTC(tahun, bulan - 1, 1)).getUTCDay() || 7;
  const out: { no: number; mula: number; tamat: number }[] = [];
  let mula = 1;
  let tamat = 8 - hari1;
  while (mula <= akhir) {
    out.push({ no: out.length + 1, mula, tamat: Math.min(tamat, akhir) });
    mula = tamat + 1;
    tamat = mula + 6;
  }
  return out;
}

/* ------------------------------ Agenda ------------------------------ */

/** Program berterusan = tiada satu pun tarikh tertentu (Gantt sahaja, tidak dihantar ke Sentra). */
export function berterusan(a: Pick<AktivitiTakwim, "sesi">): boolean {
  return a.sesi.every((s) => s.jenis === "TEMPOH");
}

export type RingkasanBulan = { bulan: number; bilangan: number; ppd: boolean };

/** Bilangan aktiviti bertarikh setiap bulan — dipapar pada pemilih bulan. */
export function ringkasanTahun(senarai: AktivitiTakwim[], tahun: number): RingkasanBulan[] {
  return BULAN.map((_, i) => {
    const g = agendaBulan(senarai, tahun, i + 1);
    return {
      bulan: i + 1,
      bilangan: g.bilangan,
      ppd: g.minggu.some((m) => m.hari.some((h) => h.item.some((x) => x.aktiviti.perluPpd))),
    };
  });
}

export type ItemAgenda = { aktiviti: AktivitiTakwim; sesi: SesiTakwim };
export type MingguAgenda = {
  no: number;
  mula: string;
  tamat: string;
  bilangan: number;
  hari: { tarikh: string; item: ItemAgenda[] }[];
};

export function agendaBulan(
  senarai: AktivitiTakwim[],
  tahun: number,
  bulan: number,
): { tempoh: ItemAgenda[]; minggu: MingguAgenda[]; bilangan: number } {
  const ym = `${tahun}-${duaDigit(bulan)}`;
  const awal = `${ym}-01`;
  const akhir = `${ym}-${duaDigit(hariDalamBulan(tahun, bulan))}`;
  const tempoh: ItemAgenda[] = [];
  const ikutHari = new Map<string, ItemAgenda[]>();
  let bilangan = 0;

  for (const aktiviti of senarai) {
    for (const sesi of aktiviti.sesi) {
      const a = sesi.mula.slice(0, 10);
      if (sesi.tamat.slice(0, 10) < awal || a > akhir) continue;
      if (sesi.jenis === "TEMPOH") {
        tempoh.push({ aktiviti, sesi });
        continue;
      }
      // Aktiviti yang bermula bulan lepas dipapar pada hari pertama bulan ini.
      const kunci = a < awal ? awal : a;
      ikutHari.set(kunci, [...(ikutHari.get(kunci) ?? []), { aktiviti, sesi }]);
      bilangan += 1;
    }
  }

  const minggu: MingguAgenda[] = [];
  for (const m of mingguBulan(tahun, bulan)) {
    const hari = [...ikutHari.entries()]
      .filter(([t]) => Number(t.slice(8, 10)) >= m.mula && Number(t.slice(8, 10)) <= m.tamat)
      .sort((x, y) => x[0].localeCompare(y[0]))
      .map(([tarikh, item]) => ({
        tarikh,
        item: item.sort((x, y) => x.sesi.mula.localeCompare(y.sesi.mula) || x.sesi.id - y.sesi.id),
      }));
    if (hari.length === 0) continue;
    minggu.push({
      no: m.no,
      mula: `${ym}-${duaDigit(m.mula)}`,
      tamat: `${ym}-${duaDigit(m.tamat)}`,
      bilangan: hari.reduce((n, h) => n + h.item.length, 0),
      hari,
    });
  }
  return { tempoh, minggu, bilangan };
}

export function tapisTakwim(
  senarai: AktivitiTakwim[],
  tapis: { fokus: KodFokus[]; carian: string; ppdSahaja: boolean },
): AktivitiTakwim[] {
  const q = tapis.carian.trim().toLowerCase().replace(/\s+/g, " ");
  return senarai.filter((a) => {
    if (tapis.fokus.length > 0 && !tapis.fokus.includes(a.fokus)) return false;
    if (tapis.ppdSahaja && !a.perluPpd) return false;
    if (!q) return true;
    return [a.aktiviti, a.sasaran, a.lokasi, a.pelaksana, fokusOleh(a.fokus).label, ...a.sesi.map((s) => s.catatan)]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
}

/* ------------------------------ Carta Gantt ------------------------------ */

export type BarGantt = { sesi: SesiTakwim; kiri: number; lebar: number; lorong: number; label: string };

/**
 * Kedudukan bar (peratus lebar tahun) + lorong supaya bar/label pendek yang berdekatan tidak bertindih.
 * `lebarPx` = anggaran lebar garis masa; `minPx` = lebar minimum satu bar.
 */
export function barGantt(
  tahun: number,
  sesi: SesiTakwim[],
  lebarPx: number,
  minPx: (label: string) => number,
): { bar: BarGantt[]; lorong: number } {
  const jumlah = hariDalamTahun(tahun);
  const hujung: number[] = [];
  const bar = [...sesi]
    .sort((a, b) => a.mula.localeCompare(b.mula) || a.id - b.id)
    .map((s) => {
      const mula = Math.max(0, indeksHari(tahun, s.mula));
      const tamat = Math.min(jumlah, indeksHari(tahun, s.tamat) + 1);
      const label = labelPendek(s);
      const px = Math.max(((tamat - mula) / jumlah) * lebarPx, minPx(label));
      const kiriPx = Math.min((mula / jumlah) * lebarPx, lebarPx - px);
      let lorong = hujung.findIndex((h) => h + 2 <= kiriPx);
      if (lorong === -1) lorong = hujung.length;
      hujung[lorong] = kiriPx + px;
      return { sesi: s, kiri: (kiriPx / lebarPx) * 100, lebar: (px / lebarPx) * 100, lorong, label };
    });
  return { bar, lorong: Math.max(1, hujung.length) };
}

/** "19", "6–8", atau "28/2–3/3" — bulan sudah jelas pada paksi. */
export function labelPendek(s: Pick<SesiTakwim, "mula" | "tamat">): string {
  const h = (iso: string) => String(Number(iso.slice(8, 10)));
  const b = (iso: string) => String(Number(iso.slice(5, 7)));
  if (s.mula.slice(0, 10) === s.tamat.slice(0, 10)) return h(s.mula);
  if (s.mula.slice(0, 7) === s.tamat.slice(0, 7)) return `${h(s.mula)}–${h(s.tamat)}`;
  return `${h(s.mula)}/${b(s.mula)}–${h(s.tamat)}/${b(s.tamat)}`;
}
