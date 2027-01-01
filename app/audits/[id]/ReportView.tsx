"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

import {
  brokenLinks,
  categories,
  cspWarning,
  daysLeft,
  expiryDate,
  fixText,
  headerLines,
  metricLines,
  notes,
  plainSummary,
  severities,
  sortFindings,
} from "../../../features/audit/display";
import { toJson, toMarkdown } from "../../../features/audit/export";
import { pointsLabel } from "../../../features/audit/score";
import type { Report } from "../../../features/audit/types";

const POLL_MS = 2000;
const COPIED_MS = 2000;

const steps: Record<string, string> = {
  fetching: "Fetching the page...",
  checking: "Running checks...",
  explaining: "Writing explanations...",
  saving: "Saving the report...",
};

const styles = {
  notice: "font-semibold",
  report: "space-y-8",
  site: "space-y-1",
  name: "text-xl font-semibold break-words",
  url: "break-all underline",
  actions: "flex flex-wrap gap-3 print:hidden",
  action: "rounded border px-4 py-2",
  section: "space-y-3",
  ring: "mx-auto size-40",
  track: "stroke-border",
  progress: "stroke-glow",
  overall: "fill-text text-[9px] font-semibold",
  outOf: "fill-muted text-[3.5px]",
  points: "text-sm font-normal text-muted",
  scores: "grid grid-cols-2 gap-3",
  score: "rounded border p-3 print:break-inside-avoid",
  scoreValue: "text-2xl font-semibold",
  metrics: "flex flex-wrap gap-x-6 gap-y-1",
  heading: "text-lg font-semibold",
  filters: "grid gap-3 sm:grid-cols-3 print:hidden",
  field: "flex flex-col gap-1",
  input: "w-full rounded border px-3 py-2",
  findings: "space-y-3",
  finding: "rounded border p-3 print:break-inside-avoid",
  findingTitle: "cursor-pointer font-semibold break-words",
  severity: "uppercase",
  tones: {
    critical: "text-critical",
    high: "text-high",
    medium: "text-medium",
    low: "text-low",
  },
  details: "mt-3 space-y-2 break-words",
  label: "font-semibold",
  copy: "rounded border px-3 py-1 print:hidden",
  warning: "rounded border p-3",
  config:
    "overflow-x-auto rounded border p-3 text-sm print:overflow-visible print:whitespace-pre-wrap",
  list: "space-y-1 break-all",
  cancel: "rounded border px-4 py-2",
};

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReportView({ id }: { id: string }) {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [severity, setSeverity] = useState("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState("");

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

  useEffect(() => {
    // A closed <details> hides its content in print, and a filter would hide issues.
    function prepare() {
      flushSync(() => {
        setSeverity("all");
        setCategory("all");
        setSearch("");
      });
      document.querySelectorAll("details").forEach((item) => {
        item.open = true;
      });
    }

    window.addEventListener("beforeprint", prepare);

    return () => window.removeEventListener("beforeprint", prepare);
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!report) return <p>Loading...</p>;

  const findings = sortFindings(report.findings);
  const config = headerLines(findings);
  const broken = brokenLinks(report);
  const host = new URL(report.url).hostname;
  const shown = findings.filter(
    (item) =>
      (severity === "all" || item.severity === severity) &&
      (category === "all" || item.category === category) &&
      `${item.title} ${item.evidence} ${item.fix}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );

  return (
    <div aria-live="polite" className={styles.report}>
      <div className={styles.site}>
        <h2 className={styles.name}>{report.pageTitle || host}</h2>
        <a href={report.url} rel="noreferrer" className={styles.url}>
          {report.url}
        </a>
        {report.expiresAt && (
          <>
            <p>
              Expires on {expiryDate(report.expiresAt)} (
              {daysLeft(report.expiresAt)})
            </p>
            <p className={styles.notice}>
              Save this page&apos;s link to open the report again before it
              expires.
            </p>
          </>
        )}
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
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() =>
                download(
                  `elxiv-audit-${host}.md`,
                  toMarkdown(report),
                  "text/markdown",
                )
              }
              className={styles.action}
            >
              Download Markdown
            </button>
            <button
              type="button"
              onClick={() =>
                download(
                  `elxiv-audit-${host}.json`,
                  toJson(report),
                  "application/json",
                )
              }
              className={styles.action}
            >
              Download JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className={styles.action}
            >
              Print / Save as PDF
            </button>
          </div>

          <section className={styles.section}>
            <svg
              viewBox="0 0 36 36"
              role="img"
              aria-label={`Overall score: ${report.score ?? "N/A"} out of 100`}
              className={styles.ring}
            >
              <circle
                cx="18"
                cy="18"
                r="16"
                fill="none"
                strokeWidth="2.5"
                className={styles.track}
              />
              <circle
                cx="18"
                cy="18"
                r="16"
                fill="none"
                strokeWidth="2.5"
                pathLength="100"
                strokeDasharray={`${report.score ?? 0} 100`}
                transform="rotate(-90 18 18)"
                className={styles.progress}
              />
              <text
                x="18"
                y="19.5"
                textAnchor="middle"
                className={styles.overall}
              >
                {report.score ?? "N/A"}
              </text>
              <text x="18" y="25" textAnchor="middle" className={styles.outOf}>
                / 100
              </text>
            </svg>
            <p>{plainSummary(report)}</p>
            {report.summary && <p>{report.summary}</p>}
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
            <ul className={styles.metrics}>
              {metricLines(report).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {notes(report).map((note) => (
              <p key={note}>{note}</p>
            ))}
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
                        <span
                          className={`${styles.severity} ${styles.tones[item.severity]}`}
                        >
                          {item.severity}
                        </span>
                        : {item.title}{" "}
                        <span className={styles.points}>
                          {pointsLabel(item)}
                        </span>
                      </summary>
                      <div className={styles.details}>
                        {item.explanation && <p>{item.explanation}</p>}
                        <p>
                          <span className={styles.label}>Evidence: </span>
                          {item.evidence}
                        </p>
                        <p>
                          <span className={styles.label}>How to fix: </span>
                          {fixText(item)}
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

          {config.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.heading}>Security headers config</h2>
              <p className={styles.warning}>{cspWarning}</p>
              <pre className={styles.config}>{config.join("\n")}</pre>
              <button
                type="button"
                onClick={() => copy("config", config.join("\n"))}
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
