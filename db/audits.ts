import "server-only";
import { and, eq, inArray, isNotNull, lte, sql } from "drizzle-orm";

import type { Finding } from "../features/checks/title";

import { getDb } from "./index";
import { audits, findings, limits } from "./schema";

export async function findAudit(id: string) {
  const [audit] = await getDb().select().from(audits).where(eq(audits.id, id));

  return audit;
}

export function listFindings(auditId: string) {
  return getDb().select().from(findings).where(eq(findings.auditId, auditId));
}

export async function insertFindings(auditId: string, items: Finding[]) {
  if (items.length === 0) return;

  await getDb()
    .insert(findings)
    .values(items.map((item) => ({ ...item, auditId })));
}

// Only a running audit may change, so a cancelled one never becomes completed.
export function updateRunning(
  id: string,
  values: Partial<typeof audits.$inferInsert>,
) {
  return getDb()
    .update(audits)
    .set(values)
    .where(and(eq(audits.id, id), eq(audits.status, "running")))
    .returning({ id: audits.id });
}

export async function deleteExpired() {
  const db = getDb();
  const expired = lte(audits.expiresAt, sql`now()`);

  await db.batch([
    db
      .delete(findings)
      .where(
        inArray(
          findings.auditId,
          db.select({ id: audits.id }).from(audits).where(expired),
        ),
      ),
    db
      .update(audits)
      .set({
        url: null,
        pageTitle: null,
        status: null,
        step: null,
        error: null,
        score: null,
        categoryScores: null,
        links: null,
        summary: null,
        ipHash: null,
        createdAt: null,
      })
      .where(and(expired, isNotNull(audits.url))),
    // IP hashes are not kept once both of their windows are over.
    db.delete(limits).where(
      sql`coalesce(${limits.blockedUntil}, ${limits.windowStartedAt} + interval '24 hours', now()) <= now()
        and coalesce(${limits.attemptsWindowStartedAt} + interval '1 hour', now()) <= now()`,
    ),
  ]);
}
