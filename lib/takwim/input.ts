import { z } from "zod";
import { KOD_FOKUS, PERINGKAT } from "./takwim";

const masa = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Tarikh atau masa tidak sah");

export const aktivitiSchema = z
  .object({
    id: z.number().int().positive().optional(),
    tahun: z.number().int().min(2020).max(2100),
    fokus: z.enum(KOD_FOKUS),
    peringkat: z.enum(PERINGKAT).default("DAERAH"),
    aktiviti: z.string().trim().min(1, "Nama aktiviti diperlukan").max(300, "Nama aktiviti terlalu panjang"),
    sasaran: z.string().trim().max(300).default(""),
    lokasi: z.string().trim().max(200).default(""),
    pelaksana: z.string().trim().max(200).default(""),
    perluPpd: z.boolean().default(false),
    skop: z.enum(["sektor", "ppd"]).default("sektor"),
    sesi: z
      .array(
        z.object({
          id: z.number().int().positive().optional(),
          jenis: z.enum(["TARIKH", "TEMPOH"]),
          mula: masa,
          tamat: masa,
          catatan: z.string().trim().max(120).default(""),
        }),
      )
      .min(1, "Sekurang-kurangnya satu tarikh diperlukan")
      .max(24, "Maksimum 24 tarikh bagi satu aktiviti"),
  })
  .superRefine((v, ctx) => {
    for (const s of v.sesi) {
      const isu = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sesi"], message });
      if (Number.isNaN(Date.parse(s.mula)) || Number.isNaN(Date.parse(s.tamat))) isu("Tarikh tidak sah");
      else if (s.tamat < s.mula) isu("Tarikh tamat mesti selepas tarikh mula");
      else if (!s.mula.startsWith(`${v.tahun}-`) || !s.tamat.startsWith(`${v.tahun}-`))
        isu(`Semua tarikh mesti dalam tahun ${v.tahun}`);
    }
  });

export type AktivitiInput = z.infer<typeof aktivitiSchema>;
