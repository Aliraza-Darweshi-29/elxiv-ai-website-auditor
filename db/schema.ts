import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const status = pgEnum("status", [
  "running",
  "completed",
  "failed",
  "cancelled",
]);

export const severity = pgEnum("severity", [
  "critical",
  "high",
  "medium",
  "low",
]);

export const category = pgEnum("category", [
  "performance",
  "accessibility",
  "seo",
  "security",
  "links",
  "structure",
]);

// Columns stay nullable because expiry keeps only id and expiresAt.
// A null expiresAt means the report never expires (the sample report).
export const audits = pgTable("audits", {
  id: uuid("id").primaryKey().defaultRandom(),
  url: text("url"),
  pageTitle: text("page_title"),
  status: status("status").default("running"),
  step: text("step"),
  error: text("error"),
  score: integer("score"),
  categoryScores: jsonb("category_scores"),
  links: jsonb("links"),
  summary: text("summary"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).default(
    sql`now() + interval '30 days'`,
  ),
});

export const limits = pgTable("limits", {
  key: text("key").primaryKey(),
  used: integer("used").notNull().default(0),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true }),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }),
  attempts: integer("attempts").notNull().default(0),
  attemptsWindowStartedAt: timestamp("attempts_window_started_at", {
    withTimezone: true,
  }),
});

export const findings = pgTable(
  "findings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    auditId: uuid("audit_id")
      .notNull()
      .references(() => audits.id, { onDelete: "cascade" }),
    category: category("category").notNull(),
    severity: severity("severity").notNull(),
    title: text("title").notNull(),
    evidence: text("evidence").notNull(),
    fix: text("fix").notNull(),
    explanation: text("explanation"),
  },
  (table) => [index("findings_audit_id_idx").on(table.auditId)],
);
