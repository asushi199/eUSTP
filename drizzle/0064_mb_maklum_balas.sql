CREATE TABLE IF NOT EXISTS "mb_borang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kod_awam" text NOT NULL,
	"token_urus_hash" text NOT NULL,
	"sektor" text NOT NULL,
	"pegawai" text NOT NULL,
	"tujuan" text DEFAULT '' NOT NULL,
	"had_item" integer DEFAULT 30 NOT NULL,
	"tarikh_tutup_maks" date NOT NULL,
	"boleh_gambar" boolean DEFAULT true NOT NULL,
	"digantung" boolean DEFAULT false NOT NULL,
	"dibuat_oleh" text DEFAULT '' NOT NULL,
	"tajuk" text DEFAULT '' NOT NULL,
	"penerangan" text DEFAULT '' NOT NULL,
	"pautan_rujukan" text DEFAULT '' NOT NULL,
	"dibuka" boolean DEFAULT false NOT NULL,
	"tarikh_tutup" date,
	"catatan_min" integer DEFAULT 30 NOT NULL,
	"gaya_5w1h" boolean DEFAULT true NOT NULL,
	"mod_bukti" text DEFAULT 'PILIHAN' NOT NULL,
	"pertama_dibuka" timestamp with time zone,
	"urus_terakhir" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mb_draf" (
	"borang_id" uuid NOT NULL,
	"school_code" text NOT NULL,
	"data" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mb_draf_borang_id_school_code_pk" PRIMARY KEY("borang_id","school_code")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mb_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"borang_id" uuid NOT NULL,
	"bil" text NOT NULL,
	"perkara" text NOT NULL,
	"tindakan" text DEFAULT '' NOT NULL,
	"panduan" text DEFAULT '' NOT NULL,
	"sasaran" text DEFAULT 'SEMUA' NOT NULL,
	"sekolah_khusus" text[] DEFAULT '{}' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mb_jawapan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"borang_id" uuid NOT NULL,
	"school_code" text NOT NULL,
	"nama_pengisi" text NOT NULL,
	"jawatan_pengisi" text NOT NULL,
	"receipt_token" text NOT NULL,
	"tarikh_hantar" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mb_jawapan_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jawapan_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"status" text NOT NULL,
	"catatan" text DEFAULT '' NOT NULL,
	"pautan_bukti" text DEFAULT '' NOT NULL,
	"foto_bukti" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_draf" ADD CONSTRAINT "mb_draf_borang_id_mb_borang_id_fk" FOREIGN KEY ("borang_id") REFERENCES "public"."mb_borang"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_draf" ADD CONSTRAINT "mb_draf_school_code_schools_code_fk" FOREIGN KEY ("school_code") REFERENCES "public"."schools"("code") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_item" ADD CONSTRAINT "mb_item_borang_id_mb_borang_id_fk" FOREIGN KEY ("borang_id") REFERENCES "public"."mb_borang"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_jawapan" ADD CONSTRAINT "mb_jawapan_borang_id_mb_borang_id_fk" FOREIGN KEY ("borang_id") REFERENCES "public"."mb_borang"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_jawapan" ADD CONSTRAINT "mb_jawapan_school_code_schools_code_fk" FOREIGN KEY ("school_code") REFERENCES "public"."schools"("code") ON DELETE restrict ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_jawapan_item" ADD CONSTRAINT "mb_jawapan_item_jawapan_id_mb_jawapan_id_fk" FOREIGN KEY ("jawapan_id") REFERENCES "public"."mb_jawapan"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mb_jawapan_item" ADD CONSTRAINT "mb_jawapan_item_item_id_mb_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."mb_item"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "mb_borang_kod_awam_uq" ON "mb_borang" USING btree ("kod_awam");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "mb_borang_token_urus_uq" ON "mb_borang" USING btree ("token_urus_hash");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mb_item_borang_sort_idx" ON "mb_item" USING btree ("borang_id","sort");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "mb_jawapan_borang_sekolah_uq" ON "mb_jawapan" USING btree ("borang_id","school_code");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "mb_jawapan_item_jawapan_item_uq" ON "mb_jawapan_item" USING btree ("jawapan_id","item_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mb_jawapan_item_item_idx" ON "mb_jawapan_item" USING btree ("item_id");--> statement-breakpoint
ALTER TABLE "public"."mb_borang" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."mb_item" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."mb_jawapan" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."mb_jawapan_item" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "public"."mb_draf" ENABLE ROW LEVEL SECURITY;
