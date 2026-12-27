import "server-only";
import { and, eq } from "drizzle-orm";

import type { Finding } from "../features/checks/title";

import { getDb } from "./index";
import { audits, findings } from "./schema";

export async function insertAudit(url: string) {
  const [audit] = await getDb()
    .insert(audits)
    .values({ url, step: "fetching" })
    .returning({ id: audits.id });

  return audit.id;
}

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
