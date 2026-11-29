ALTER TABLE "settings" ADD COLUMN "pagespeed_key_ciphertext" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "pagespeed_key_hint" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "pagespeed_key_updated_at" timestamp with time zone;