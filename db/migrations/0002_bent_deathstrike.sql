CREATE TABLE "limits" (
	"key" text PRIMARY KEY NOT NULL,
	"used" integer DEFAULT 0 NOT NULL,
	"window_started_at" timestamp with time zone,
	"blocked_until" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"attempts_window_started_at" timestamp with time zone
);
