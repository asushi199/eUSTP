CREATE TABLE IF NOT EXISTS "kunjung_bantu_pss_sesi" (
	"kod" text PRIMARY KEY NOT NULL,
	"tahun" integer NOT NULL,
	"pusingan" text NOT NULL,
	"status" text DEFAULT 'DITUTUP' NOT NULL,
	"tarikh_mula" date,
	"tarikh_akhir" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "kunjung_bantu_pss_sesi_satu_dibuka_uq" ON "kunjung_bantu_pss_sesi" USING btree ("status") WHERE status = 'DIBUKA';--> statement-breakpoint
ALTER TABLE "public"."kunjung_bantu_pss_sesi" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Sesi yang sudah ada rekod/draf didaftarkan sebagai DITUTUP supaya kekal dalam penapis laporan.
INSERT INTO "kunjung_bantu_pss_sesi" ("kod", "tahun", "pusingan", "status")
SELECT s, substring(s from 1 for 4)::integer, substring(s from 6), 'DITUTUP'
FROM (
	SELECT "sesi" AS s FROM "kunjung_bantu_pss"
	UNION
	SELECT substring("sesi" from 5) AS s FROM "kunjung_bantu_draf" WHERE "sesi" LIKE 'PSS:%'
) x
WHERE s ~ '^[0-9]{4}-(AWAL|AKHIR)$'
ON CONFLICT ("kod") DO NOTHING;
