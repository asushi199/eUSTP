import { z } from "zod";
import {
  DPD_JENIS_PROGRAM_OPTIONS,
  DPD_LOKASI_OPTIONS,
  DPD_ZON_OPTIONS,
  resolveDpdSelection,
} from "./dpd-options";
import { PSS_DIMENSI_KOD_LIST } from "./pss-options";

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tarikh tidak sah.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Tarikh tidak sah.");

const nonNegInt = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,7}$/, `${label} mesti nombor bulat antara 0 hingga 9,999,999.`)
    .transform(Number);

export const dpdFormSchema = z
  .object({
    tarikh: isoDateSchema,
    schoolCode: z.string().trim().min(1, "Sila pilih sekolah."),
    zon: z.enum(DPD_ZON_OPTIONS, { message: "Sila pilih Zon CoE." }),
    namaProgram: z
      .string()
      .trim()
      .min(3, "Sila isi nama program (sekurang-kurangnya 3 aksara).")
      .max(300, "Nama program terlalu panjang."),
    lokasiKategori: z.enum(DPD_LOKASI_OPTIONS, { message: "Sila pilih tempat/lokasi program." }),
    lokasiLain: z.string().trim().max(250, "Lokasi terlalu panjang.").default(""),
    jenisProgram: z.enum(DPD_JENIS_PROGRAM_OPTIONS, { message: "Sila pilih jenis program." }),
    bilMurid: nonNegInt("Bil. murid"),
    bilGuru: nonNegInt("Bil. guru"),
    bilPentadbir: nonNegInt("Bil. pentadbir"),
    bilSwasta: nonNegInt("Bil. warga sektor swasta"),
    terasKod: z.string().trim().min(1, "Sila pilih Teras Dasar Pendidikan Digital."),
    strategiKod: z.string().trim().min(1, "Sila pilih Strategi."),
    inisiatifKod: z.string().trim().min(1, "Sila pilih Inisiatif."),
  })
  .superRefine((data, ctx) => {
    if (data.lokasiKategori === "LAIN-LAIN" && !data.lokasiLain) {
      ctx.addIssue({
        code: "custom",
        path: ["lokasiLain"],
        message: "Sila nyatakan lokasi program.",
      });
    }
    if (!resolveDpdSelection(data.terasKod, data.strategiKod, data.inisiatifKod)) {
      ctx.addIssue({
        code: "custom",
        path: ["inisiatifKod"],
        message: "Gabungan Teras, Strategi dan Inisiatif tidak sah.",
      });
    }
  });

export const pssFormSchema = z
  .object({
    schoolCode: z.string().trim().min(1, "Sila pilih sekolah."),
    zon: z.enum(DPD_ZON_OPTIONS, { message: "Sila pilih Zon CoE." }),
    dimensi: z.enum(PSS_DIMENSI_KOD_LIST as [string, ...string[]], {
      message: "Sila pilih dimensi PSS.",
    }),
    namaProgram: z
      .string()
      .trim()
      .min(3, "Sila isi nama program (sekurang-kurangnya 3 aksara).")
      .max(300, "Nama program terlalu panjang."),
    tarikhMula: isoDateSchema,
    tarikhTamat: isoDateSchema,
    tempoh: z
      .string()
      .trim()
      .min(1, "Sila nyatakan tempoh program (cth. 1 hari).")
      .max(100, "Tempoh terlalu panjang."),
    bilGuru: nonNegInt("Bil. pegawai/guru"),
    bilMurid: nonNegInt("Bil. murid"),
    objektif: z
      .string()
      .trim()
      .min(1, "Sila isi objektif program.")
      .max(5000, "Objektif terlalu panjang."),
    ringkasan: z
      .string()
      .trim()
      .min(1, "Sila isi ringkasan program.")
      .max(8000, "Ringkasan terlalu panjang."),
    impak: z
      .string()
      .trim()
      .min(1, "Sila isi impak aktiviti kepada kemenjadian murid.")
      .max(5000, "Impak terlalu panjang."),
  })
  .superRefine((data, ctx) => {
    if (data.tarikhTamat < data.tarikhMula) {
      ctx.addIssue({
        code: "custom",
        path: ["tarikhTamat"],
        message: "Tarikh tamat tidak boleh lebih awal daripada tarikh mula.",
      });
    }
  });

/** Sahkan bait ajaib imej (JPEG / PNG / WebP) sebelum muat naik ke Drive. */
export function detectLaporanImageType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export const LAPORAN_PHOTO_MAX_BYTES = 4 * 1024 * 1024;
