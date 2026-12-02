/**
 * Mod Pembentangan alat Maklum Balas Sekolah — logik tulen (tiada akses DB; selamat untuk klien).
 * Dipindahkan daripada mod pembentangan MJKD (v2) dan dihadkan kepada MAKLUM BALAS sahaja:
 * Pembukaan → Papan Pemuka → satu slaid setiap perkara (mozek sekolah) → Semua Soalan → Penutup.
 * Tiada kehadiran / minit / bahan / slaid Canva. Jumlah sekolah SENTIASA dikira daripada data.
 *
 * Nama medan (`para`, `mukaSurat`, `maklumBalasId`, `perkaraId`) dikekalkan seperti MJKD supaya
 * komponen pembentangan boleh dipindah tanpa banyak ubahan — `para` = Bil. perkara borang,
 * `mukaSurat` sentiasa kosong.
 */
import { kenalJenisSekolah, peringkat } from "@/lib/sekolah/jenis-sekolah";
import { STATUS_MB } from "./enums";
import { hitungKemajuan, kiraStatus, type BilanganStatus } from "./ringkasan";
import { itemUntukSekolah } from "./sasaran";

export const PANJANG_RINGKAS = 240;

/* --------------------------------- data --------------------------------- */

export type PerkaraPembentangan = {
  id: string;
  /** Bil. perkara. */
  para: string;
  /** Tiada dalam alat ini (sentiasa ""). */
  mukaSurat: string;
  perkara: string;
  tindakan: string;
  sasaran: string;
  sekolahKhusus: string[];
  aktif: boolean;
  sort: number;
};

export type SekolahPembentangan = { code: string; name: string; zone?: string };

export type MaklumBalasPembentangan = {
  id: string;
  schoolCode: string;
  namaPengisi?: string;
  jawatanPengisi?: string;
  /** ISO — masa dihantar (untuk "BARU" dan paparan Spotlight). */
  tarikhHantar?: string;
};

export type ItemPembentangan = {
  /** id jawapan item (togol Sorotan). */
  id?: string;
  maklumBalasId: string;
  perkaraId: string;
  status: string;
  catatan: string;
  pautanBukti: string;
  fotoBukti?: string[];
  /** ★ Sorotan — tanda sahaja, tidak menentukan susunan slaid. */
  dipilih: boolean;
};

export type BorangPembentangan = {
  tajuk: string;
  sektor: string;
  pegawai: string;
  /** "20 Disember 2026" atau "" */
  tarikhTutup: string;
};

/** Muatan penuh mod pembentangan (boleh disiri — dihantar pelayan & disimpan di localStorage). */
export type DataPentas = {
  borang: BorangPembentangan;
  perkara: PerkaraPembentangan[];
  sekolah: SekolahPembentangan[];
  maklumBalas: MaklumBalasPembentangan[];
  items: ItemPembentangan[];
  /** ISO — masa data dimuat di pelayan. */
  dimuatPada: string;
};

/** Tandatangan ringan untuk polling: berubah = muat semula penuh. */
export type VersiPentas = { utama: string };

/* ------------------------------- jenis slaid ------------------------------- */

export type Bab = "pembukaan" | "maklum-balas" | "penutup";

/** `pendek` = label tab bar atas (krom); `label` penuh untuk Navigator. */
export const SENARAI_BAB: readonly { id: Bab; label: string; pendek?: string }[] = [
  { id: "pembukaan", label: "Pembukaan" },
  { id: "maklum-balas", label: "Maklum Balas" },
  { id: "penutup", label: "Penutup" },
];

type Asas = { kunci: string; bab: Bab; tajuk: string };

export type SlaidPembukaan = Asas & {
  jenis: "pembukaan";
  sekolahDihantar: number;
  sekolahJumlah: number;
};

export type BarisAnalisis = {
  perkaraId: string;
  para: string;
  mukaSurat: string;
  perkaraRingkas: string;
  bilangan: BilanganStatus;
  /** Sekolah (terpakai) yang telah menjawab. */
  dihantar: number;
  /** Sekolah yang perkara ini terpakai. */
  dijangka: number;
};

export type Analisis = {
  baris: BarisAnalisis[];
  sekolahDihantar: number;
  sekolahJumlah: number;
};

export type PapanPemuka = {
  kpi: {
    sekolahDihantar: number;
    sekolahJumlah: number;
    /** Semua jawapan terpakai merentas perkara. */
    bilangan: BilanganStatus;
  };
  perkara: BarisAnalisis[];
};

export type SlaidPapanPemuka = Asas & { jenis: "papan-pemuka" } & PapanPemuka;

export type TileSekolah = {
  kod: string;
  nama: string;
  namaPendek: string;
  /** null = belum menghantar. */
  status: string | null;
  itemId: string | null;
  sorotan: boolean;
  baru: boolean;
};

export type SlaidPerkara = Asas & {
  jenis: "perkara";
  perkaraId: string;
  para: string;
  mukaSurat: string;
  perkara: string;
  tindakan: string;
  bilangan: BilanganStatus;
  dihantar: number;
  dijangka: number;
  jubin: TileSekolah[];
};

/** Status jubin mozek "Semua soalan" bagi sekolah yang telah menghantar. */
export const STATUS_HANTAR = "HANTAR";

export type SlaidSemuaSoalan = Asas & {
  jenis: "semua-soalan";
  bilangan: BilanganStatus;
  sekolahDihantar: number;
  sekolahJumlah: number;
  jubin: TileSekolah[];
};

export type SlaidPenutup = Asas & {
  jenis: "penutup";
  sekolahDihantar: number;
  sekolahJumlah: number;
  /** null = tiada jawapan lagi. */
  peratusSelesai: number | null;
};

export type Slaid = SlaidPembukaan | SlaidPapanPemuka | SlaidPerkara | SlaidSemuaSoalan | SlaidPenutup;

/* --------------------------------- bantuan --------------------------------- */

/** Potong teks panjang pada sempadan perkataan dengan "…". */
export function ringkasTeks(teks: string, maks = PANJANG_RINGKAS): string {
  const t = teks.trim().replace(/\s+/g, " ");
  if (t.length <= maks) return t;
  const potong = t.slice(0, maks);
  const ruang = potong.lastIndexOf(" ");
  return `${(ruang > maks * 0.6 ? potong.slice(0, ruang) : potong).replace(/[\s,;:.\-–]+$/, "")}…`;
}

function isihPerkara<T extends { sort: number; para: string }>(perkara: readonly T[]): T[] {
  return [...perkara].sort((a, b) => a.sort - b.sort || a.para.localeCompare(b.para, "ms"));
}

const AKRONIM_SEKOLAH = new Set([
  "SK",
  "SJK",
  "SJKC",
  "SJK(C)",
  "SJKT",
  "SJK(T)",
  "SM",
  "SMK",
  "SMJK",
  "SMKA",
  "SMA",
  "SMS",
  "SMT",
  "SMV",
  "SBP",
  "SABK",
  "SRA",
  "KV",
  "MRSM",
  "PPD",
  "KPM",
  "FELDA",
  "LKTP",
  "(C)",
  "(T)",
  "II",
  "III",
  "IV",
]);

/** "SK MUHAMMAD SAMAN" -> "SK Muhammad Saman" (akronim jenis sekolah kekal huruf besar). */
export function namaPendek(nama: string): string {
  return nama
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const besar = w.toUpperCase();
      if (AKRONIM_SEKOLAH.has(besar) || /\d/.test(w)) return besar;
      return w.toLowerCase().replace(/(^|[-/('.])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
    })
    .join(" ");
}

/**
 * Saiz jubin mozek supaya SEMUA sekolah muat tanpa tatal: pilih bilangan lajur yang memberi fon
 * terbesar (nama 2 baris mesti muat). Bilangan kecil -> jubin besar (lebar maks 420px).
 */
export function ukuranMozek(
  n: number,
  lebar: number,
  tinggi: number,
): { lajur: number; w: number; h: number; fon: number; gap: number } {
  const gap = 8;
  const bil = Math.max(1, n);
  let terbaik: { lajur: number; w: number; h: number; fon: number } | null = null;
  for (let c = 1; c <= Math.min(14, bil); c += 1) {
    const w = Math.min(420, (lebar - (c - 1) * gap) / c);
    const baris = Math.ceil(bil / c);
    const h = Math.min(120, w * 0.62, (tinggi - (baris - 1) * gap) / baris);
    const fon = Math.min(30, h * 0.33, w / 9.5);
    if (!terbaik || fon > terbaik.fon + 0.2) terbaik = { lajur: c, w, h, fon };
  }
  const t = terbaik!;
  return {
    lajur: t.lajur,
    w: Math.floor(t.w * 10) / 10,
    h: Math.floor(t.h * 10) / 10,
    fon: Math.max(12, Math.round(t.fon * 10) / 10),
    gap,
  };
}

/* ------------------------------- Maklum Balas ------------------------------- */

type InputMaklumBalas = {
  perkara: readonly PerkaraPembentangan[];
  sekolah: readonly SekolahPembentangan[];
  maklumBalas: readonly Pick<MaklumBalasPembentangan, "id" | "schoolCode">[];
  items: readonly ItemPembentangan[];
};

const terpakaiKepada = (p: PerkaraPembentangan, sekolah: readonly SekolahPembentangan[]) =>
  sekolah.filter((s) => itemUntukSekolah([p], s).length > 0);

/** Satu baris bagi setiap perkara aktif — kiraan status + "dihantar x / y sekolah terpakai". */
export function binaAnalisis(input: InputMaklumBalas): Analisis {
  const kodMengikutMb = new Map(input.maklumBalas.map((m) => [m.id, m.schoolCode]));
  const aktif = input.perkara.filter((p) => p.aktif);
  const baris: BarisAnalisis[] = isihPerkara(aktif).map((p) => {
    const kodTerpakai = new Set(terpakaiKepada(p, input.sekolah).map((s) => s.code));
    const itemTerpakai = input.items.filter((it) => {
      const kod = kodMengikutMb.get(it.maklumBalasId);
      return it.perkaraId === p.id && kod !== undefined && kodTerpakai.has(kod);
    });
    return {
      perkaraId: p.id,
      para: p.para,
      mukaSurat: p.mukaSurat,
      perkaraRingkas: ringkasTeks(p.perkara, 110),
      bilangan: kiraStatus(itemTerpakai),
      dihantar: itemTerpakai.length,
      dijangka: kodTerpakai.size,
    };
  });
  const kemajuan = hitungKemajuan(
    input.sekolah.map((s) => ({ code: s.code, name: s.name, zone: s.zone ?? "" })),
    aktif,
    new Set(input.maklumBalas.map((m) => m.schoolCode)),
  );
  return { baris, sekolahDihantar: kemajuan.dihantar, sekolahJumlah: kemajuan.dijangka };
}

/** Papan Pemuka: KPI keseluruhan + baris setiap perkara. */
export function kiraPapanPemuka(input: InputMaklumBalas): PapanPemuka {
  const a = binaAnalisis(input);
  const bilangan = { jumlah: 0 } as BilanganStatus;
  for (const s of STATUS_MB) bilangan[s] = 0;
  for (const b of a.baris) {
    for (const s of STATUS_MB) bilangan[s] += b.bilangan[s];
    bilangan.jumlah += b.bilangan.jumlah;
  }
  return {
    kpi: { sekolahDihantar: a.sekolahDihantar, sekolahJumlah: a.sekolahJumlah, bilangan },
    perkara: a.baris,
  };
}

/** 0 = SR, 1 = SM, 2 = jenis tidak dikenali. */
function kedudukanPeringkat(j: { kod: string; nama: string }): number {
  const jenis = kenalJenisSekolah(j.nama, j.kod);
  if (!jenis) return 2;
  return peringkat(jenis) === "SR" ? 0 : 1;
}

/**
 * Jubin mozek satu perkara: SEMUA sekolah yang perkara itu terpakai (belum menghantar = status
 * null), SR dahulu kemudian SM (jenis tidak dikenali di hujung), dalam setiap peringkat ikut kod.
 */
export function binaMozek(
  p: PerkaraPembentangan,
  sekolah: readonly SekolahPembentangan[],
  maklumBalas: readonly MaklumBalasPembentangan[],
  items: readonly ItemPembentangan[],
  opts: { baru?: ReadonlySet<string> } = {},
): TileSekolah[] {
  const mbMengikutKod = new Map(maklumBalas.map((m) => [m.schoolCode, m]));
  const itemMengikutMb = new Map(items.filter((it) => it.perkaraId === p.id).map((it) => [it.maklumBalasId, it]));
  return terpakaiKepada(p, sekolah)
    .map((s) => {
      const mb = mbMengikutKod.get(s.code);
      const it = mb ? itemMengikutMb.get(mb.id) : undefined;
      return {
        kod: s.code,
        nama: s.name,
        namaPendek: namaPendek(s.name),
        status: it ? it.status : null,
        itemId: it?.id ?? null,
        sorotan: Boolean(it?.dipilih),
        baru: Boolean(it && opts.baru?.has(s.code)),
      };
    })
    .sort((a, b) => kedudukanPeringkat(a) - kedudukanPeringkat(b) || a.kod.localeCompare(b.kod));
}

/** Jubin "Semua soalan": sekolah yang sekurang-kurangnya satu perkara aktif terpakai; status HANTAR / null. */
export function binaMozekSekolah(
  perkara: readonly PerkaraPembentangan[],
  sekolah: readonly SekolahPembentangan[],
  maklumBalas: readonly MaklumBalasPembentangan[],
  opts: { baru?: ReadonlySet<string> } = {},
): TileSekolah[] {
  const aktif = perkara.filter((p) => p.aktif);
  const kodHantar = new Set(maklumBalas.map((m) => m.schoolCode));
  return sekolah
    .filter((s) => itemUntukSekolah(aktif, s).length > 0)
    .map((s) => {
      const hantar = kodHantar.has(s.code);
      return {
        kod: s.code,
        nama: s.name,
        namaPendek: namaPendek(s.name),
        status: hantar ? STATUS_HANTAR : null,
        itemId: null,
        sorotan: false,
        baru: Boolean(hantar && opts.baru?.has(s.code)),
      };
    })
    .sort((a, b) => kedudukanPeringkat(a) - kedudukanPeringkat(b) || a.kod.localeCompare(b.kod));
}

export type JawapanPerkara = { perkara: PerkaraPembentangan; item: ItemPembentangan | null };

/** Semua jawapan satu sekolah: setiap perkara aktif yang terpakai (ikut susunan borang). */
export function jawapanSemuaPerkara(
  data: Pick<DataPentas, "perkara" | "sekolah" | "maklumBalas" | "items">,
  kod: string,
): { sekolah: SekolahPembentangan | null; mb: MaklumBalasPembentangan | null; baris: JawapanPerkara[] } {
  const sekolah = data.sekolah.find((s) => s.code === kod) ?? null;
  const mb = data.maklumBalas.find((m) => m.schoolCode === kod) ?? null;
  if (!sekolah) return { sekolah, mb, baris: [] };
  const itemIkutPerkara = new Map(
    mb ? data.items.filter((it) => it.maklumBalasId === mb.id).map((it) => [it.perkaraId, it]) : [],
  );
  const baris = isihPerkara(itemUntukSekolah(data.perkara.filter((p) => p.aktif), sekolah)).map((p) => ({
    perkara: p,
    item: itemIkutPerkara.get(p.id) ?? null,
  }));
  return { sekolah, mb, baris };
}

/** Urutan Spotlight (←/→): sekolah yang telah menghantar sahaja, ikut susunan mozek. */
export function urutanSpotlight(jubin: readonly TileSekolah[]): string[] {
  return jubin.filter((j) => j.status !== null).map((j) => j.kod);
}

/** Jawapan satu sekolah bagi satu perkara (untuk Spotlight). */
export function jawapanSekolah(
  data: Pick<DataPentas, "sekolah" | "maklumBalas" | "items">,
  perkaraId: string,
  kod: string,
): {
  sekolah: SekolahPembentangan | null;
  mb: MaklumBalasPembentangan | null;
  item: ItemPembentangan | null;
} {
  const sekolah = data.sekolah.find((s) => s.code === kod) ?? null;
  const mb = data.maklumBalas.find((m) => m.schoolCode === kod) ?? null;
  const item = mb ? (data.items.find((it) => it.maklumBalasId === mb.id && it.perkaraId === perkaraId) ?? null) : null;
  return { sekolah, mb, item };
}

/** Sekolah yang baru menghantar / mengemas kini antara dua muatan (denyutan "BARU"). */
export function bezaData(
  lama: Pick<DataPentas, "maklumBalas">,
  baru: Pick<DataPentas, "maklumBalas">,
): { maklumBalas: Set<string> } {
  const masaLama = new Map(lama.maklumBalas.map((m) => [m.schoolCode, m.tarikhHantar ?? ""]));
  const maklumBalas = new Set<string>();
  for (const m of baru.maklumBalas) {
    const sebelum = masaLama.get(m.schoolCode);
    if (sebelum === undefined || (m.tarikhHantar ?? "") > sebelum) maklumBalas.add(m.schoolCode);
  }
  return { maklumBalas };
}

/* ---------------------------------- Dek ---------------------------------- */

export type InputDek = {
  data: DataPentas;
  /** Kod sekolah yang baru menghantar (denyutan BARU pada mozek). */
  baru?: ReadonlySet<string>;
};

/** Kunci slaid perkara (stabil merentas penyegaran data). */
export const kunciPerkara = (perkaraId: string) => `perkara-${perkaraId}`;
export const KUNCI_SEMUA_SOALAN = "semua-soalan";
export const KUNCI_PAPAN_PEMUKA = "papan-pemuka";

/**
 * Dek: Pembukaan → Papan Pemuka → satu slaid bagi SETIAP perkara aktif (walaupun belum ada
 * jawapan) → Semua Soalan → Penutup. `kunci` stabil supaya kedudukan kekal selepas data disegarkan.
 */
export function binaDek({ data, baru }: InputDek): Slaid[] {
  const papan = kiraPapanPemuka(data);
  const { sekolahDihantar, sekolahJumlah, bilangan } = papan.kpi;
  const dek: Slaid[] = [
    { jenis: "pembukaan", kunci: "pembukaan", bab: "pembukaan", tajuk: "Pembukaan", sekolahDihantar, sekolahJumlah },
    { jenis: "papan-pemuka", kunci: KUNCI_PAPAN_PEMUKA, bab: "maklum-balas", tajuk: "Papan Pemuka", ...papan },
  ];
  const barisIkutId = new Map(papan.perkara.map((b) => [b.perkaraId, b]));
  for (const p of isihPerkara(data.perkara.filter((x) => x.aktif))) {
    const b = barisIkutId.get(p.id)!;
    dek.push({
      jenis: "perkara",
      kunci: kunciPerkara(p.id),
      bab: "maklum-balas",
      tajuk: `Perkara ${p.para}`,
      perkaraId: p.id,
      para: p.para,
      mukaSurat: p.mukaSurat,
      perkara: p.perkara,
      tindakan: p.tindakan,
      bilangan: b.bilangan,
      dihantar: b.dihantar,
      dijangka: b.dijangka,
      jubin: binaMozek(p, data.sekolah, data.maklumBalas, data.items, { baru }),
    });
  }
  dek.push(
    {
      jenis: "semua-soalan",
      kunci: KUNCI_SEMUA_SOALAN,
      bab: "maklum-balas",
      tajuk: "Semua Soalan",
      bilangan,
      sekolahDihantar,
      sekolahJumlah,
      jubin: binaMozekSekolah(data.perkara, data.sekolah, data.maklumBalas, { baru }),
    },
    {
      jenis: "penutup",
      kunci: "penutup",
      bab: "penutup",
      tajuk: "Terima kasih",
      sekolahDihantar,
      sekolahJumlah,
      peratusSelesai: bilangan.jumlah ? Math.round((bilangan.SELESAI / bilangan.jumlah) * 100) : null,
    },
  );
  return dek;
}

/** Indeks slaid selepas dek dibina semula: ikut `kunci`; jika hilang, slaid pertama bab yang sama. */
export function cariIndeks(dek: readonly Slaid[], kunci: string, bab: Bab, lalai = 0): number {
  const i = dek.findIndex((s) => s.kunci === kunci);
  if (i >= 0) return i;
  const j = dek.findIndex((s) => s.bab === bab);
  return j >= 0 ? j : Math.min(lalai, dek.length - 1);
}
