/**
 * Import pukal perkara (tulen — dikongsi pelayar & pelayan).
 * Sumber: Excel (.xlsx), CSV, atau tampal terus dari Excel/Sheets (TSV). Baris pertama boleh
 * menjadi pengepala (dikenal pasti mengikut nama lajur); tanpa pengepala, susunan lajur =
 * `LAJUR_TEMPLAT`.
 */
import { SASARAN_MB, type SasaranMb } from "./enums";
import { itemInputSchema, type ItemInput } from "./validation";

export const LAJUR_TEMPLAT = ["Bil", "Perkara", "Tindakan", "Panduan", "Sasaran", "Kod sekolah khusus"] as const;

export const CONTOH_TEMPLAT: string[][] = [
  [
    "1",
    "Pelaksanaan Program Literasi Digital bagi murid Tahun 4.",
    "Laksanakan sekurang-kurangnya satu sesi dan rekod bilangan murid terlibat.",
    "Rujuk surat siaran bil. 12/2026.",
    "SR",
    "",
  ],
  [
    "2",
    "Penubuhan jawatankuasa pelaksana di peringkat sekolah.",
    "Kemukakan senarai AJK.",
    "",
    "SEMUA",
    "",
  ],
  ["3", "Perkara khusus untuk sekolah tertentu sahaja.", "", "", "", "ABA1001, ABC1053"],
];

type Kunci = "bil" | "perkara" | "tindakan" | "panduan" | "sasaran" | "sekolahKhusus";

const SUSUNAN_LALAI: Kunci[] = ["bil", "perkara", "tindakan", "panduan", "sasaran", "sekolahKhusus"];

function normal(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Nama lajur → kunci. */
function kenalLajur(nama: string): Kunci | null {
  const n = normal(nama);
  if (!n) return null;
  if (/^(bil|no|nombor|para|item no|#)( perkara)?$/.test(n)) return "bil";
  if (/^(perkara|soalan|item|isu|perkara tindakan|keterangan)$/.test(n)) return "perkara";
  if (/^(tindakan|tindakan sekolah|tindakan diperlukan)$/.test(n)) return "tindakan";
  if (/^(panduan|nota|catatan|penerangan)$/.test(n)) return "panduan";
  if (/^(sasaran|sasaran sekolah|peringkat)$/.test(n)) return "sasaran";
  if (/(kod sekolah|sekolah khusus|khusus)/.test(n)) return "sekolahKhusus";
  return null;
}

/** Tukar teks sasaran bebas kepada kod. "" → SEMUA; null = tidak dikenali. */
export function tafsirSasaran(raw: string): SasaranMb | null {
  const n = normal(raw);
  if (!n || n === "semua" || n === "semua sekolah" || n === "all") return "SEMUA";
  if (n === "sr" || n === "rendah" || n === "sekolah rendah") return "SR";
  if (n === "sm" || n === "menengah" || n === "sekolah menengah") return "SM";
  if (n === "sjk" || n === "sjkc sjkt" || n === "sjk c sjk t" || n === "sjkc dan sjkt") return "SJK";
  const atas = raw.trim().toUpperCase();
  return (SASARAN_MB as readonly string[]).includes(atas) ? (atas as SasaranMb) : null;
}

/** Pecah teks tampal (TSV daripada Excel/Sheets, sel boleh berbilang baris dalam "…"). */
export function pecahTampal(teks: string): string[][] {
  const out: string[][] = [];
  let baris: string[] = [];
  let sel = "";
  let dalamPetik = false;
  const s = teks.replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i]!;
    if (dalamPetik) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          sel += '"';
          i += 1;
        } else {
          dalamPetik = false;
        }
      } else {
        sel += c;
      }
      continue;
    }
    if (c === '"' && sel === "") {
      dalamPetik = true;
    } else if (c === "\t") {
      baris.push(sel);
      sel = "";
    } else if (c === "\n") {
      baris.push(sel);
      out.push(baris);
      baris = [];
      sel = "";
    } else {
      sel += c;
    }
  }
  if (sel !== "" || baris.length > 0) {
    baris.push(sel);
    out.push(baris);
  }
  return out;
}

export type BarisImport = { baris: number; item: ItemInput };
export type RalatImport = { baris: number; mesej: string };

export type HasilImport = {
  items: BarisImport[];
  ralat: RalatImport[];
  /** Pengepala dikenal pasti pada baris pertama. */
  adaPengepala: boolean;
};

/**
 * Tafsir jadual (baris × sel teks) kepada perkara. Baris kosong diabaikan. Bil. kosong →
 * nombor berturutan selepas `bilMula`. Kod sekolah khusus disemak terhadap `kodSah` (jika diberi).
 */
export function tafsirJadualItem(
  jadual: readonly (readonly unknown[])[],
  opts: { bilMula?: number; kodSah?: ReadonlySet<string> } = {},
): HasilImport {
  const baris = jadual.map((r) => r.map((c) => (c == null ? "" : String(c).trim())));
  let susunan = SUSUNAN_LALAI;
  let mula = 0;
  const pertama = baris.find((r) => r.some(Boolean));
  let adaPengepala = false;
  if (pertama) {
    const kunci = pertama.map(kenalLajur);
    if (kunci.includes("perkara")) {
      adaPengepala = true;
      susunan = kunci as Kunci[];
      mula = baris.indexOf(pertama) + 1;
    }
  }

  const items: BarisImport[] = [];
  const ralat: RalatImport[] = [];
  let auto = opts.bilMula ?? 0;
  for (let i = mula; i < baris.length; i += 1) {
    const r = baris[i]!;
    if (!r.some(Boolean)) continue;
    const nilai: Partial<Record<Kunci, string>> = {};
    susunan.forEach((k, j) => {
      if (k && nilai[k] === undefined) nilai[k] = r[j] ?? "";
    });
    const nomborBaris = i + 1;
    const sasaran = tafsirSasaran(nilai.sasaran ?? "");
    if (!sasaran) {
      ralat.push({ baris: nomborBaris, mesej: `Sasaran "${nilai.sasaran}" tidak dikenali (guna SEMUA, SR, SM atau SJK).` });
      continue;
    }
    const sekolahKhusus = [
      ...new Set(
        (nilai.sekolahKhusus ?? "")
          .split(/[\s,;/]+/)
          .map((k) => k.trim().toUpperCase())
          .filter(Boolean),
      ),
    ];
    if (opts.kodSah) {
      const tiada = sekolahKhusus.filter((k) => !opts.kodSah!.has(k));
      if (tiada.length > 0) {
        ralat.push({ baris: nomborBaris, mesej: `Kod sekolah tidak dijumpai: ${tiada.join(", ")}.` });
        continue;
      }
    }
    auto += 1;
    const parsed = itemInputSchema.safeParse({
      bil: nilai.bil || String(auto),
      perkara: nilai.perkara ?? "",
      tindakan: nilai.tindakan ?? "",
      panduan: nilai.panduan ?? "",
      sasaran,
      sekolahKhusus,
    });
    if (!parsed.success) {
      ralat.push({ baris: nomborBaris, mesej: parsed.error.issues[0]?.message ?? "Baris tidak sah." });
      continue;
    }
    items.push({ baris: nomborBaris, item: parsed.data });
  }
  return { items, ralat, adaPengepala };
}
