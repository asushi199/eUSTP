CREATE TABLE IF NOT EXISTS "kunjung_bantu_pss" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sesi" text NOT NULL,
	"school_code" text NOT NULL,
	"nama_pelapor" text DEFAULT '' NOT NULL,
	"jawapan" jsonb NOT NULL,
	"gambar_path" text DEFAULT '' NOT NULL,
	"gambar_url" text DEFAULT '' NOT NULL,
	"receipt_token" text NOT NULL,
	"status" text DEFAULT 'DIHANTAR' NOT NULL,
	"tarikh_hantar" timestamp with time zone DEFAULT now() NOT NULL,
	"semakan" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"isu" text DEFAULT '' NOT NULL,
	"ulasan_pegawai" text DEFAULT '' NOT NULL,
	"nama_pegawai" text DEFAULT '' NOT NULL,
	"jawatan_pegawai" text DEFAULT '' NOT NULL,
	"tarikh_penilaian" date,
	"disemak_pada" timestamp with time zone,
	"disahkan_pada" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "kunjung_bantu_pss" ADD CONSTRAINT "kunjung_bantu_pss_school_code_schools_code_fk" FOREIGN KEY ("school_code") REFERENCES "public"."schools"("code") ON DELETE restrict ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "kunjung_bantu_pss_sesi_sekolah_uq" ON "kunjung_bantu_pss" USING btree ("sesi","school_code");--> statement-breakpoint
ALTER TABLE "public"."kunjung_bantu_pss" ENABLE ROW LEVEL SECURITY;
