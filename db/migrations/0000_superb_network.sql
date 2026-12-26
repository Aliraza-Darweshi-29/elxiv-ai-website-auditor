CREATE TYPE "public"."category" AS ENUM('performance', 'accessibility', 'seo', 'security', 'links', 'structure');--> statement-breakpoint
CREATE TYPE "public"."severity" AS ENUM('critical', 'high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('running', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TABLE "audits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text,
	"status" "status" DEFAULT 'running',
	"step" text,
	"error" text,
	"score" integer,
	"category_scores" jsonb,
	"links" jsonb,
	"summary" text,
	"ip_hash" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"expires_at" timestamp with time zone DEFAULT now() + interval '30 days'
);
--> statement-breakpoint
CREATE TABLE "findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audit_id" uuid NOT NULL,
	"category" "category" NOT NULL,
	"severity" "severity" NOT NULL,
	"title" text NOT NULL,
	"evidence" text NOT NULL,
	"fix" text NOT NULL,
	"explanation" text
);
--> statement-breakpoint
ALTER TABLE "findings" ADD CONSTRAINT "findings_audit_id_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "public"."audits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "findings_audit_id_idx" ON "findings" USING btree ("audit_id");