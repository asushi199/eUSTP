import { z } from "zod";
import {
  CATATAN_MIN_MAKS,
  isStatusMb,
  statusPerluBukti,
  type ModBukti,
  type StatusMb,
} from "./enums";

export const CATATAN_MAX = 2000;
export const PAUTAN_MAX = 500;
/** Gambar bukti setiap perkara (Google Drive). */
export const FOTO_BUKTI_MAKS = 3;
/** Had saiz satu gambar selepas dimampatkan di pelayar. */
export const FOTO_BUKTI_MAKS_BYTE = 2.5 * 1024 * 1024;
/** "drive/{fileId}" (rekod sedia ada) atau "drive/{fileId}~{hmac}" (baru dimuat naik). */
const PATH_FOTO = /^drive\/[A-Za-z0-9_-]{10,}(~[a-f0-9]{32})?$/;

/** Contoh 5W1H (pemegang tempat catatan). */
export const CONTOH_5W1H =
  "Contoh — Apa: Taklimat program kepada ibu bapa Tahun 4. Siapa: GB, PK Kurikulum dan 58 ibu bapa. Bila: 12 Mac 2026. Di mana: Dewan sekolah. Mengapa: Memberi kefahaman tentang program. Bagaimana: Taklimat 30 minit diikuti sesi soal jawab.";

/** Format gambar bukti yang sah (tandatangan disemak di pelayan, `foto-token.ts`). */
export function isPathFotoBukti(v: string): boolean {
  return PATH_FOTO.test(v);
}

function idFoto(path: string): string {
  return encodeURIComponent(path.replace(/^drive\//, "").replace(/~.*$/, ""));
}

/** URL gambar kecil Drive untuk <img> (lebar `sz` px). Menerima path atau token. */
export function urlFotoBukti(path: string, sz = 1200): string {
  return `https://drive.google.com/thumbnail?id=${idFoto(path)}&sz=w${sz}`;
}

/** Pautan buka fail Drive (saiz penuh). */
export function urlBukaFotoBukti(path: string): string {
  return `https://drive.google.com/file/d/${idFoto(path)}/view`;
}

/** Pautan mesti URL http(s) yang sah. */
export function isPautanHttp(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/* ============================== Jawapan sekolah ============================== */

/** Tetapan borang yang mempengaruhi pengesahan jawapan. */
export type TetapanJawapan = {
  catatanMin: number;
  modBukti: ModBukti;
  bolehGambar: boolean;
};

export type ItemRujukan = { id: string; bil: string };

const itemSchema = z.object({
  itemId: z.string().min(1),
  status: z.string(),
  catatan: z.string().max(CATATAN_MAX, "Catatan terlalu panjang."),
  pautanBukti: z.string().max(PAUTAN_MAX, "Pautan bukti terlalu panjang."),
  fotoBukti: z.array(z.string().max(200)).optional(),
});

const submissionShape = z.object({
  namaPengisi: z
    .string()
    .trim()
    .min(1, "Sila isi nama pengisi.")
    .max(200, "Nama pengisi terlalu panjang."),
  jawatanPengisi: z
    .string()
    .trim()
    .min(1, "Sila isi jawatan pengisi.")
    .max(120, "Jawatan pengisi terlalu panjang."),
  items: z.array(itemSchema),
});

export type JawapanItemData = {
  itemId: string;
  status: StatusMb;
  catatan: string;
  pautanBukti: string;
  fotoBukti: string[];
};

export type JawapanData = {
  namaPengisi: string;
  jawatanPengisi: string;
  items: JawapanItemData[];
};

export type SahkanResult = { ok: true; data: JawapanData } | { ok: false; error: string };

/** Catatan wajib bagi status ini? (Tidak Berkaitan sentiasa pilihan.) */
export function catatanWajib(status: string, t: Pick<TetapanJawapan, "catatanMin">): boolean {
  return t.catatanMin > 0 && status !== "TIDAK_BERKAITAN";
}

/** Bukti wajib bagi status ini? */
export function buktiWajib(status: string, t: Pick<TetapanJawapan, "modBukti">): boolean {
  return t.modBukti === "WAJIB" && statusPerluBukti(status);
}

/** Satu perkara lengkap (untuk tanda ✓ dan kiraan kemajuan di borang). */
export function itemLengkap(
  j: { status: string; catatan: string; pautanBukti: string; fotoBukti: string[] } | undefined,
  t: TetapanJawapan,
): boolean {
  if (!j?.status) return false;
  if (catatanWajib(j.status, t) && j.catatan.trim().length < t.catatanMin) return false;
  if (buktiWajib(j.status, t) && !j.pautanBukti.trim() && (!t.bolehGambar || j.fotoBukti.length === 0)) {
    return false;
  }
  return true;
}

/**
 * Sahkan penghantaran satu sekolah.
 * - Nama dan jawatan pengisi wajib.
 * - Setiap perkara terpakai mesti ada status sah; perkara luar senarai ditolak.
 * - Catatan: min `catatanMin` aksara (0 = pilihan) kecuali Tidak Berkaitan.
 * - Bukti: mod TIADA → dikosongkan; pautan mesti http(s); ≤ 3 gambar (jika dibenarkan);
 *   mod WAJIB → pautan atau gambar bagi Selesai / Dalam Pelaksanaan.
 */
export function sahkanJawapan(
  input: unknown,
  terpakai: readonly ItemRujukan[],
  t: TetapanJawapan,
): SahkanResult {
  const shape = submissionShape.safeParse(input);
  if (!shape.success) {
    return { ok: false, error: shape.error.issues[0]?.message ?? "Input tidak sah." };
  }

  const byId = new Map(terpakai.map((p) => [p.id, p]));
  const seen = new Set<string>();
  for (const it of shape.data.items) {
    if (!byId.has(it.itemId)) {
      return { ok: false, error: "Terdapat perkara yang tidak berkaitan dengan sekolah ini." };
    }
    if (seen.has(it.itemId)) {
      return { ok: false, error: "Terdapat perkara yang dihantar berganda." };
    }
    seen.add(it.itemId);
  }

  const items: JawapanItemData[] = [];
  for (const p of terpakai) {
    const it = shape.data.items.find((x) => x.itemId === p.id);
    const rujuk = `Perkara ${p.bil}`;
    if (!it || !isStatusMb(it.status)) {
      return { ok: false, error: `${rujuk}: sila pilih status.` };
    }
    const catatan = it.catatan.trim();
    if (catatanWajib(it.status, t) && catatan.length < t.catatanMin) {
      return {
        ok: false,
        error: `${rujuk}: catatan sekurang-kurangnya ${t.catatanMin} aksara diperlukan.`,
      };
    }
    const tiadaBukti = t.modBukti === "TIADA";
    const pautanBukti = tiadaBukti ? "" : it.pautanBukti.trim();
    if (pautanBukti && !isPautanHttp(pautanBukti)) {
      return { ok: false, error: `${rujuk}: pautan bukti mesti bermula dengan http:// atau https://.` };
    }
    const fotoBukti = tiadaBukti || !t.bolehGambar ? [] : [...new Set(it.fotoBukti ?? [])];
    if (fotoBukti.length > FOTO_BUKTI_MAKS) {
      return { ok: false, error: `${rujuk}: maksimum ${FOTO_BUKTI_MAKS} gambar bukti.` };
    }
    if (!fotoBukti.every(isPathFotoBukti)) {
      return { ok: false, error: `${rujuk}: gambar bukti tidak sah. Sila muat naik semula.` };
    }
    if (buktiWajib(it.status, t) && !pautanBukti && fotoBukti.length === 0) {
      return {
        ok: false,
        error: `${rujuk}: bukti wajib — beri pautan${t.bolehGambar ? " atau gambar" : ""}.`,
      };
    }
    items.push({ itemId: p.id, status: it.status, catatan, pautanBukti, fotoBukti });
  }

  return {
    ok: true,
    data: {
      namaPengisi: shape.data.namaPengisi,
      jawatanPengisi: shape.data.jawatanPengisi,
      items,
    },
  };
}

/* ============================== Perkara (sektor) ============================== */

export const itemInputSchema = z.object({
  bil: z.string().trim().min(1, "Bil. perkara wajib.").max(20, "Bil. terlalu panjang (maks 20)."),
  perkara: z
    .string()
    .trim()
    .min(3, "Perkara wajib (sekurang-kurangnya 3 aksara).")
    .max(2000, "Perkara terlalu panjang (maks 2000)."),
  tindakan: z.string().trim().max(1000, "Tindakan terlalu panjang (maks 1000)."),
  panduan: z.string().trim().max(1000, "Panduan terlalu panjang (maks 1000)."),
  sasaran: z.enum(["SEMUA", "SR", "SM", "SJK"], {
    errorMap: () => ({ message: "Sasaran mesti SEMUA, SR, SM atau SJK." }),
  }),
  sekolahKhusus: z.array(z.string().trim().toUpperCase().max(20)).max(200),
});

export type ItemInput = z.infer<typeof itemInputSchema>;

export const tetapanSchema = z.object({
  tajuk: z.string().trim().min(3, "Tajuk wajib (sekurang-kurangnya 3 aksara).").max(200, "Tajuk terlalu panjang."),
  penerangan: z.string().trim().max(3000, "Penerangan terlalu panjang (maks 3000)."),
  pautanRujukan: z
    .string()
    .trim()
    .max(PAUTAN_MAX, "Pautan rujukan terlalu panjang.")
    .refine((v) => !v || isPautanHttp(v), "Pautan rujukan mesti bermula dengan http:// atau https://."),
  tarikhTutup: z.string().trim(),
  catatanMin: z.coerce
    .number()
    .int("Aksara minimum mesti nombor bulat.")
    .min(0, "Aksara minimum tidak boleh negatif.")
    .max(CATATAN_MIN_MAKS, `Aksara minimum maks ${CATATAN_MIN_MAKS}.`),
  gaya5w1h: z.boolean(),
  modBukti: z.enum(["TIADA", "PILIHAN", "WAJIB"]),
});

export type TetapanInput = z.infer<typeof tetapanSchema>;
