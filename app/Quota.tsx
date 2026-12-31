"use client";

import { useEffect, useState } from "react";

type Limit = { max: number; remaining: number; resetAt: number | null };

const styles = {
  box: "space-y-1 rounded border bg-surface p-3 text-sm text-muted",
  clock: "font-mono",
};

function clock(ms: number) {
  const seconds = Math.ceil(ms / 1000);

  return [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((part) => String(Math.floor(part)).padStart(2, "0"))
    .join(":");
}

export default function Quota() {
  const [quota, setQuota] = useState<{ ip: Limit; site: Limit }>();
  const [now, setNow] = useState(0);
  const [version, setVersion] = useState(0);

  const ipReset = quota?.ip.resetAt;
  const siteReset = quota?.site.resetAt;

  useEffect(() => {
    let stopped = false;

    async function load() {
      try {
        const response = await fetch("/api/quota");
        const body = await response.json();

        if (!response.ok || stopped) return;
        setNow(Date.now());
        setQuota(body);
      } catch {
        // The counter is only information. The server still enforces limits.
      }
    }

    load();

    return () => {
      stopped = true;
    };
  }, [version]);

  useEffect(() => {
    const resets = [ipReset, siteReset].filter((time) => time != null);

    if (resets.length === 0) return;

    const timer = setInterval(() => {
      const time = Date.now();

      setNow(time);
      if (time >= Math.min(...resets)) {
        clearInterval(timer);
        setVersion((value) => value + 1);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [ipReset, siteReset]);

  if (!quota) return null;

  const rows = [
    ["Your audits", quota.ip],
    ["Site-wide audits", quota.site],
  ] as const;

  return (
    <div className={styles.box}>
      {rows.map(([label, limit]) => (
        <p key={label}>
          {label}: {limit.remaining} of {limit.max} left.{" "}
          {limit.resetAt ? (
            <>
              Resets in{" "}
              <span className={styles.clock}>
                {clock(Math.max(0, limit.resetAt - now))}
              </span>
            </>
          ) : (
            "The 24-hour period starts with the first completed audit."
          )}
        </p>
      ))}
      <p>
        Limits keep this tool free by preventing heavy traffic and server costs.
      </p>
    </div>
  );
}
