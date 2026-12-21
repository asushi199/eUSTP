ALTER TABLE "laporan_dpd" ADD COLUMN IF NOT EXISTS "kategori_pelapor" text DEFAULT 'GPICT' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_pss" ADD COLUMN IF NOT EXISTS "kategori_pelapor" text DEFAULT 'GPM' NOT NULL;--> statement-breakpoint
ALTER TABLE "kunjung_bantu" ADD COLUMN IF NOT EXISTS "nama_pelapor" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "kunjung_bantu" ADD COLUMN IF NOT EXISTS "kategori_pelapor" text DEFAULT '' NOT NULL;
