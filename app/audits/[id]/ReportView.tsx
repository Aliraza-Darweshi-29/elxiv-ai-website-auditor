"use client";

import { useEffect, useState } from "react";

import type { Report } from "../../../features/audit/types";

const POLL_MS = 2000;

const categories = [
  ["performance", "Performance (mobile)"],
  ["accessibility", "Accessibility (mobile)"],
  ["seo", "SEO"],
  ["security", "Security"],
  ["links", "Links"],
  ["structure", "Structure"],
] as const;

const severities = ["critical", "high", "medium", "low"] as const;

const verdicts = [
  [90, "is in good shape"],
  [70, "is mostly healthy but needs a few fixes"],
  [50, "needs work"],
  [0, "needs urgent attention"],
] as const;

const steps: Record<string, string> = {
  fetching: "Fetching the page...",
  checking: "Running checks...",
  saving: "Saving the report...",
};

const headerPattern = /[A-Z][A-Za-z]*(?:-[A-Za-z]+)+: .+$/;

const styles = {
  report: "space-y-8",
  site: "space-y-1",
  name: "text-xl font-semibold break-words",
  url: "break-all underline",
  section: "space-y-3",
  overall: "text-5xl font-semibold",
  outOf: "text-base",
  scores: "grid grid-cols-2 gap-3",
  score: "rounded border p-3",
  scoreValue: "text-2xl font-semibold",
  metrics: "flex flex-wrap gap-x-6 gap-y-1",
  heading: "text-lg font-semibold",
  findings: "space-y-3",
  finding: "rounded border p-3",
  findingTitle: "cursor-pointer font-semibold break-words",
  severity: "uppercase",
  details: "mt-3 space-y-2 break-words",
  label: "font-semibold",
  warning: "rounded border p-3",
  config: "overflow-x-auto rounded border p-3 text-sm",
  cancel: "rounded border px-4 py-2",
};

function summarize(report: Report) {
  const { score, categoryScores, findings } = report;
  const counts = severities.flatMap((level) => {
    const total = findings.filter((item) => item.severity === level).length;

    return total > 0 ? [`${total} ${level}`] : [];
  });
  const scored = categories.flatMap(([key, label]) => {
    const value = categoryScores?.[key];

    return typeof value === "number" ? [{ label, value }] : [];
  });
  const weakest = scored.sort((a, b) => a.value - b.value)[0];
  const verdict = verdicts.find(([min]) => score !== null && score >= min);

  return [
    verdict
      ? `This page scored ${score} out of 100 and ${verdict[1]}.`
      : "There is not enough data for an overall score.",
    findings.length === 0
      ? "No issues were found."
      : `We found ${findings.length} ${findings.length === 1 ? "issue" : "issues"} (${counts.join(", ")}).`,
    weakest && weakest.value < 100
      ? `The weakest area is ${weakest.label}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export default function ReportView({ id }: { id: string }) {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");

  const metrics = report?.categoryScores?.metrics;

  async function cancel() {
    const response = await fetch(`/api/audits/${id}/cancel`, {
      method: "POST",
    });

    // On failure the next poll shows what really happened.
    if (response.ok && report) setReport({ ...report, status: "cancelled" });
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function load() {
      try {
        const response = await fetch(`/api/audits/${id}`);
        const body = await response.json();

        if (stopped) return;
        if (!response.ok) {
          setError(body.error);
          return;
        }
        setReport(body);
        if (body.status === "running") timer = setTimeout(load, POLL_MS);
      } catch {
        if (!stopped) setError("Something went wrong. Please reload the page.");
      }
    }

    load();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!report) return <p>Loading...</p>;

  const findings = [...report.findings].sort(
    (a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity),
  );
  const headerLines = findings.flatMap((item) =>
    item.category === "security" ? (item.fix.match(headerPattern) ?? []) : [],
  );

  return (
    <div aria-live="polite" className={styles.report}>
      <div className={styles.site}>
        <h2 className={styles.name}>
          {report.pageTitle || new URL(report.url).hostname}
        </h2>
        <a href={report.url} rel="noreferrer" className={styles.url}>
          {report.url}
        </a>
      </div>

      {report.status === "running" && (
        <>
          <p>{steps[report.step ?? ""] ?? "Working..."}</p>
          <button type="button" onClick={cancel} className={styles.cancel}>
            Cancel
          </button>
        </>
      )}
      {report.status === "failed" && <p role="alert">{report.error}</p>}
      {report.status === "cancelled" && <p>This audit was cancelled.</p>}

      {report.status === "completed" && (
        <>
          <section className={styles.section}>
            <p className={styles.overall}>
              {report.score ?? "N/A"}
              <span className={styles.outOf}> / 100</span>
            </p>
            <p>{summarize(report)}</p>
            <ul className={styles.scores}>
              {categories.map(([key, label]) => (
                // Reports saved before scoring have no own-category scores.
                <li key={key} className={styles.score}>
                  <p>{label}</p>
                  <p className={styles.scoreValue}>
                    {report.categoryScores?.[key] ?? "N/A"}
                  </p>
                </li>
              ))}
            </ul>
            {report.categoryScores && (
              <ul className={styles.metrics}>
                <li>
                  LCP:{" "}
                  {metrics ? `${(metrics.lcp / 1000).toFixed(1)} s` : "N/A"}
                </li>
                <li>CLS: {metrics ? metrics.cls.toFixed(2) : "N/A"}</li>
                <li>
                  TBT: {metrics ? `${Math.round(metrics.tbt)} ms` : "N/A"}
                </li>
              </ul>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.heading}>Issues</h2>
            {findings.length === 0 && <p>No issues found.</p>}
            <ul className={styles.findings}>
              {findings.map((item) => (
                <li
                  key={`${item.category}:${item.title}`}
                  className={styles.finding}
                >
                  <details>
                    <summary className={styles.findingTitle}>
                      <span className={styles.severity}>{item.severity}</span>:{" "}
                      {item.title}
                    </summary>
                    <div className={styles.details}>
                      <p>
                        <span className={styles.label}>Evidence: </span>
                        {item.evidence}
                      </p>
                      <p>
                        <span className={styles.label}>How to fix: </span>
                        {item.category === "security" &&
                        headerPattern.test(item.fix)
                          ? "Add the header from the security config below."
                          : item.fix}
                      </p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>

          {headerLines.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.heading}>Security headers config</h2>
              <p className={styles.warning}>
                Test the Content-Security-Policy header first. A wrong policy
                can break the site, so start with the Report-Only version.
              </p>
              <pre className={styles.config}>{headerLines.join("\n")}</pre>
            </section>
          )}
        </>
      )}
    </div>
  );
}
