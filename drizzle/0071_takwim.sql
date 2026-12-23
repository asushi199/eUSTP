CREATE TABLE IF NOT EXISTS "takwim_aktiviti" (
	"id" serial PRIMARY KEY NOT NULL,
	"tahun" integer NOT NULL,
	"fokus" text NOT NULL,
	"peringkat" text DEFAULT 'DAERAH' NOT NULL,
	"aktiviti" text NOT NULL,
	"sasaran" text DEFAULT '' NOT NULL,
	"lokasi" text DEFAULT '' NOT NULL,
	"pelaksana" text DEFAULT '' NOT NULL,
	"perlu_ppd" boolean DEFAULT false NOT NULL,
	"skop" text DEFAULT 'sektor' NOT NULL,
	"kategori" text DEFAULT 'tambahan' NOT NULL,
	"created_by_user_id" integer REFERENCES "users"("id") ON DELETE SET NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "takwim_aktiviti_skop_check" CHECK ("skop" IN ('sektor', 'ppd')),
	CONSTRAINT "takwim_aktiviti_kategori_check" CHECK ("kategori" IN ('rancangan', 'tambahan'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "takwim_sesi" (
	"id" serial PRIMARY KEY NOT NULL,
	"aktiviti_id" integer NOT NULL REFERENCES "takwim_aktiviti"("id") ON DELETE CASCADE,
	"jenis" text DEFAULT 'TARIKH' NOT NULL,
	"mula" timestamp with time zone NOT NULL,
	"tamat" timestamp with time zone NOT NULL,
	"catatan" text DEFAULT '' NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"sentra_status" text DEFAULT 'TIADA' NOT NULL,
	"sentra_id" integer,
	"sentra_ralat" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "takwim_sesi_jenis_check" CHECK ("jenis" IN ('TARIKH', 'TEMPOH')),
	CONSTRAINT "takwim_sesi_sentra_status_check" CHECK ("sentra_status" IN ('TIADA', 'MENUNGGU', 'SIAP', 'GAGAL')),
	CONSTRAINT "takwim_sesi_julat_check" CHECK ("tamat" >= "mula")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "takwim_aktiviti_tahun_idx" ON "takwim_aktiviti" USING btree ("tahun");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "takwim_sesi_aktiviti_idx" ON "takwim_sesi" USING btree ("aktiviti_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "takwim_sesi_tertunggak_idx" ON "takwim_sesi" USING btree ("id") WHERE sentra_status IN ('MENUNGGU', 'GAGAL');--> statement-breakpoint
ALTER TABLE "public"."takwim_aktiviti" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "public"."takwim_sesi" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Takwim lama (benam Google Calendar dalam Direktori USTP) dimansuhkan.
DELETE FROM "app_settings" WHERE "key" IN ('takwim_title', 'takwim_embed_url');
