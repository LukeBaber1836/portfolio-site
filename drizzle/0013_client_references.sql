CREATE TYPE "public"."reference_source" AS ENUM('admin', 'client');--> statement-breakpoint
ALTER TABLE "project_references" ADD COLUMN "added_by" "reference_source" DEFAULT 'admin' NOT NULL;