import type { Finding } from "../checks/title";

import type { Report } from "./types";

export const categories = [
  ["performance", "Performance (mobile)"],
  ["accessibility", "Accessibility (mobile)"],
  ["seo", "SEO"],
  ["security", "Security"],
  ["links", "Links"],
  ["structure", "Structure"],
] as const;

export const severities = ["critical", "high", "medium", "low"] as const;

export const cspWarning =
  "Test the Content-Security-Policy header first. A wrong policy can break the site, so start with the Report-Only version.";

const verdicts = [
  [90, "is in good shape"],
  [70, "is mostly healthy but needs a few fixes"],
  [50, "needs work"],
  [0, "needs urgent attention"],
] as const;

const headerPattern = /[A-Z][A-Za-z]*(?:-[A-Za-z]+)+: .+$/;

export function expiryDate(expiresAt: string) {
  return new Date(expiresAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function daysLeft(expiresAt: string) {
  const days = Math.ceil((Date.parse(expiresAt) - Date.now()) / 86_400_000);

  return `${days} ${days === 1 ? "day" : "days"} left`;
}

export function sortFindings(findings: Finding[]) {
  return [...findings].sort(
    (a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity),
  );
}

function headerFix(item: Finding) {
  return item.category === "security"
    ? item.fix.match(headerPattern)?.[0]
    : undefined;
}

export function headerLines(findings: Finding[]) {
  return findings.flatMap((item) => headerFix(item) ?? []);
}

export function fixText(item: Finding) {
  return headerFix(item)
    ? "Add the header from the security config below."
    : item.fix;
}

export function brokenLinks(report: Report) {
  // Reports saved before link results were stored have no links.
  return report.links?.items.filter((item) => item.state === "broken") ?? [];
}

export function metricLines(report: Report) {
  const metrics = report.categoryScores?.metrics;

  return [
    `LCP: ${metrics ? `${(metrics.lcp / 1000).toFixed(1)} s` : "N/A"}`,
    `CLS: ${metrics ? metrics.cls.toFixed(2) : "N/A"}`,
    `TBT: ${metrics ? `${Math.round(metrics.tbt)} ms` : "N/A"}`,
  ];
}

export function notes(report: Report) {
  const missing = categories.some(
    ([key]) => typeof report.categoryScores?.[key] !== "number",
  );

  return [
    missing
      ? "N/A means this check could not run or was not recorded. It is left out of the overall score."
      : "",
    report.summary ? "" : "No AI explanation is included in this report.",
  ].filter(Boolean);
}

export function plainSummary(report: Report) {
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
