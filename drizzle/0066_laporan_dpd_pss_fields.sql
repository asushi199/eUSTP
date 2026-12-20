ALTER TABLE "laporan_pss" ALTER COLUMN "jawatan" SET DEFAULT 'GPM';--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "school_code" text;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "zon" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "lokasi_kategori" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "teras_kod" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "strategi_kod" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "inisiatif_kod" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "nama_pelapor" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_dpd" ADD COLUMN "jawatan_pelapor" text DEFAULT 'GPICT' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_pss" ADD COLUMN "zon" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_pss" ADD COLUMN "dimensi" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "laporan_pss" ADD COLUMN "tempoh" text DEFAULT '' NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "laporan_dpd" ADD CONSTRAINT "laporan_dpd_school_code_schools_code_fk" FOREIGN KEY ("school_code") REFERENCES "public"."schools"("code") ON DELETE restrict ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "laporan_dpd_school_code_idx" ON "laporan_dpd" USING btree ("school_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "laporan_dpd_teras_kod_idx" ON "laporan_dpd" USING btree ("teras_kod");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "laporan_pss_dimensi_idx" ON "laporan_pss" USING btree ("dimensi");