ALTER TABLE "laporan_dpd" ADD COLUMN IF NOT EXISTS "kategori_pelapor" text DEFAULT 'GPICT' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_pss" ADD COLUMN IF NOT EXISTS "kategori_pelapor" text DEFAULT 'GPM' NOT NULL;
