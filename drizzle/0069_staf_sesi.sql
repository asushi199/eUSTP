CREATE TABLE IF NOT EXISTS "staf_sesi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" integer NOT NULL,
	"cara" text DEFAULT 'KATA_LALUAN' NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"ip" text DEFAULT '' NOT NULL,
	"log_masuk_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"aktif_terakhir" timestamp with time zone DEFAULT now() NOT NULL,
	"tamat_pada" timestamp with time zone,
	"sebab_tamat" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "staf_sesi" ADD CONSTRAINT "staf_sesi_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "staf_sesi_user_idx" ON "staf_sesi" USING btree ("user_id","aktif_terakhir");--> statement-breakpoint
ALTER TABLE "public"."staf_sesi" ENABLE ROW LEVEL SECURITY;
