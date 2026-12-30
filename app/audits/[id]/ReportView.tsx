"use client";

import { useEffect, useState } from "react";

import type { Report } from "../../../features/audit/types";

const POLL_MS = 2000;
const COPIED_MS = 2000;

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
  filters: "grid gap-3 sm:grid-cols-3",
  field: "flex flex-col gap-1",
  input: "w-full rounded border px-3 py-2",
  copy: "rounded border px-3 py-1",
  list: "space-y-1 break-all",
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
  const [severity, setSeverity] = useState("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState("");

  const metrics = report?.categoryScores?.metrics;

  async function cancel() {
    const response = await fetch(`/api/audits/${id}/cancel`, {
      method: "POST",
    });

    // On failure the next poll shows what really happened.
    if (response.ok && report) setReport({ ...report, status: "cancelled" });
  }

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), COPIED_MS);
    } catch {
      // The browser can block clipboard access, so the label just stays "Copy".
    }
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

  const shown = findings.filter(
    (item) =>
      (severity === "all" || item.severity === severity) &&
      (category === "all" || item.category === category) &&
      `${item.title} ${item.evidence} ${item.fix}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  // Reports saved before link results were stored have no links.
  const broken =
    report.links?.items.filter((item) => item.state === "broken") ?? [];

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
            {findings.length > 0 && (
              <>
                <div className={styles.filters}>
                  <label className={styles.field}>
                    Severity
                    <select
                      value={severity}
                      onChange={(event) => setSeverity(event.target.value)}
                      className={styles.input}
                    >
                      <option value="all">All</option>
                      {severities.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.field}>
                    Category
                    <select
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      className={styles.input}
                    >
                      <option value="all">All</option>
                      {categories.map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.field}>
                    Search
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className={styles.input}
                    />
                  </label>
                </div>
                {shown.length === 0 && <p>No issues match the filters.</p>}
              </>
            )}
            <ul className={styles.findings}>
              {shown.map((item) => {
                const key = `${item.category}:${item.title}`;

                return (
                  <li key={key} className={styles.finding}>
                    <details>
                      <summary className={styles.findingTitle}>
                        <span className={styles.severity}>{item.severity}</span>
                        : {item.title}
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
                        <button
                          type="button"
                          onClick={() =>
                            copy(
                              key,
                              `${item.severity.toUpperCase()}: ${item.title}\nEvidence: ${item.evidence}\nHow to fix: ${item.fix}`,
                            )
                          }
                          className={styles.copy}
                        >
                          {copied === key ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </details>
                  </li>
                );
              })}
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
              <button
                type="button"
                onClick={() => copy("config", headerLines.join("\n"))}
                className={styles.copy}
              >
                {copied === "config" ? "Copied" : "Copy config"}
              </button>
            </section>
          )}

          {report.links && (
            <section className={styles.section}>
              <h2 className={styles.heading}>Links</h2>
              <p>
                {report.links.checked} of {report.links.total} links checked.
              </p>
              {broken.length === 0 ? (
                <p>No broken links found.</p>
              ) : (
                <>
                  <p>
                    {broken.length} broken{" "}
                    {broken.length === 1 ? "link" : "links"}:
                  </p>
                  <ul className={styles.list}>
                    {broken.map((item) => (
                      <li key={item.url}>{item.url}</li>
                    ))}
                  </ul>
                </>
              )}
              <details>
                <summary className={styles.findingTitle}>
                  All checked links
                </summary>
                <ul className={styles.details}>
                  {report.links.items.map((item) => (
                    <li key={item.url}>
                      {item.state}: {item.url}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )}
        </>
      )}
    </div>
  );
}
