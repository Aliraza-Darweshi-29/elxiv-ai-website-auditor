import "server-only";
import { and, eq, sql } from "drizzle-orm";

import { DEADLINE_MS, IP_MAX, SITE_MAX } from "../features/limits/rules";
import type { Quota } from "../features/limits/types";

import { getDb } from "./index";
import { audits } from "./schema";

const SITE_KEY = "site";

// A full window ends at blocked_until, any other one 24 hours after it started.
function windowEnd(prefix = "") {
  return sql.raw(
    `coalesce(${prefix}blocked_until, ${prefix}window_started_at + interval '24 hours')`,
  );
}

function usedBy(key: string) {
  return sql`coalesce((select used from limits where key = ${key} and ${windowEnd()} > now()), 0)`;
}

function resetOf(key: string) {
  return sql`(select extract(epoch from ${windowEnd()}) * 1000 from limits where key = ${key} and ${windowEnd()} > now())`;
}

// Older runs are stuck and will never finish, so they stop holding a slot.
function runningBy(ipHash?: string) {
  const owner = ipHash ? sql`and ip_hash = ${ipHash}` : sql``;

  return sql`(select count(*) from audits where status = 'running' and created_at > now() - make_interval(secs => ${DEADLINE_MS / 1000}) ${owner})`;
}

export async function countAttempt(ipHash: string) {
  const { rows } = await getDb().execute(sql`
    insert into limits as l (key, attempts, attempts_window_started_at)
    values (${ipHash}, 1, now())
    on conflict (key) do update set
      attempts = case when l.attempts_window_started_at > now() - interval '1 hour' then l.attempts + 1 else 1 end,
      attempts_window_started_at = case when l.attempts_window_started_at > now() - interval '1 hour' then l.attempts_window_started_at else now() end
    returning attempts
  `);

  return Number(rows[0].attempts);
}

export async function reserveAudit(url: string, ipHash: string) {
  const db = getDb();
  // The lock makes parallel requests wait, so two cannot take the last slot.
  const [, { rows }] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtext('audit-quota'))`),
    db.execute(sql`
      insert into audits (url, step, ip_hash)
      select ${url}, 'fetching', ${ipHash}
      where ${usedBy(ipHash)} + ${runningBy(ipHash)} < ${IP_MAX}
        and ${usedBy(SITE_KEY)} + ${runningBy()} < ${SITE_MAX}
      returning id
    `),
  ]);

  const [row] = rows;

  return typeof row?.id === "string" ? row.id : undefined;
}

export async function readQuota(ipHash: string): Promise<Quota> {
  const {
    rows: [row],
  } = await getDb().execute(sql`
    select
      ${usedBy(ipHash)} as ip_used,
      ${runningBy(ipHash)} as ip_running,
      ${resetOf(ipHash)} as ip_reset,
      ${usedBy(SITE_KEY)} as site_used,
      ${runningBy()} as site_running,
      ${resetOf(SITE_KEY)} as site_reset
  `);
  const usage = (name: "ip" | "site") => ({
    used: Number(row[`${name}_used`]),
    running: Number(row[`${name}_running`]),
    resetAt: row[`${name}_reset`] ? Number(row[`${name}_reset`]) : null,
  });

  return { ip: usage("ip"), site: usage("site") };
}

export async function completeAudit(
  id: string,
  values: Partial<typeof audits.$inferInsert>,
) {
  const db = getDb();
  const active = sql`${windowEnd("l.")} > now()`;

  // Both run in one transaction. The row lock keeps a cancel from landing
  // between charging the quota and completing the audit.
  await db.batch([
    db.execute(sql`
      with done as (
        select ip_hash, created_at from audits
        where id = ${id} and status = 'running'
        for update
      )
      insert into limits as l (key, used, window_started_at)
      select owner.key, 1, done.created_at
      from done cross join lateral (values (done.ip_hash), (${SITE_KEY})) as owner(key)
      where owner.key is not null
      on conflict (key) do update set
        used = case when ${active} then l.used + 1 else 1 end,
        window_started_at = case when ${active} then l.window_started_at else excluded.window_started_at end,
        blocked_until = case
          when ${active} and l.used + 1 >= case when l.key = ${SITE_KEY} then ${SITE_MAX}::int else ${IP_MAX}::int end
          then coalesce(l.blocked_until, now() + interval '24 hours')
        end
    `),
    db
      .update(audits)
      .set({ ...values, status: "completed" })
      .where(and(eq(audits.id, id), eq(audits.status, "running"))),
  ]);
}
