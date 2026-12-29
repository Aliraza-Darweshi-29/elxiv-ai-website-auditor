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

const steps: Record<string, string> = {
  fetching: "Fetching the page...",
  checking: "Running checks...",
  saving: "Saving the report...",
};

const styles = {
  report: "space-y-4",
  url: "break-all underline",
  finding: "font-semibold",
  cancel: "rounded border px-4 py-2",
};

export default function ReportView({ id }: { id: string }) {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");

  const metrics = report?.categoryScores?.metrics;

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

  async function cancel() {
    const response = await fetch(`/api/audits/${id}/cancel`, {
      method: "POST",
    });

    // On failure the next poll shows what really happened.
    if (response.ok && report) setReport({ ...report, status: "cancelled" });
  }

  if (error) return <p role="alert">{error}</p>;
  if (!report) return <p>Loading...</p>;

  return (
    <div aria-live="polite" className={styles.report}>
      <a href={report.url} rel="noreferrer" className={styles.url}>
        {report.url}
      </a>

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
          {report.pageTitle && <p>Title: {report.pageTitle}</p>}
          {report.categoryScores && (
            <>
              <p>Overall score: {report.score ?? "N/A"}</p>
              <ul>
                {categories.map(([key, label]) => (
                  // Reports saved before scoring have no own-category scores.
                  <li key={key}>
                    {label}: {report.categoryScores?.[key] ?? "N/A"}
                  </li>
                ))}
              </ul>
              <ul>
                <li>
                  LCP:{" "}
                  {metrics ? `${(metrics.lcp / 1000).toFixed(1)} s` : "N/A"}
                </li>
                <li>CLS: {metrics ? metrics.cls.toFixed(2) : "N/A"}</li>
                <li>
                  TBT: {metrics ? `${Math.round(metrics.tbt)} ms` : "N/A"}
                </li>
              </ul>
            </>
          )}
          {report.findings.length === 0 && <p>No issues found.</p>}
          {report.findings.map((finding) => (
            <div key={finding.title}>
              <h2 className={styles.finding}>
                {finding.title} ({finding.severity})
              </h2>
              <p>{finding.evidence}</p>
              <p>{finding.fix}</p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
