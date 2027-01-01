import {
  brokenLinks,
  categories,
  cspWarning,
  expiryDate,
  fixText,
  headerLines,
  metricLines,
  notes,
  plainSummary,
  sortFindings,
} from "./display";
import { pointsLabel } from "./score";
import type { Report } from "./types";

export function toJson(report: Report) {
  const findings = sortFindings(report.findings);

  return JSON.stringify(
    {
      url: report.url,
      pageTitle: report.pageTitle,
      score: report.score,
      summary: plainSummary(report),
      aiSummary: report.summary,
      categoryScores: report.categoryScores,
      notes: notes(report),
      findings,
      securityHeaders: headerLines(findings),
      links: report.links,
      expiresAt: report.expiresAt,
    },
    null,
    2,
  );
}

export function toMarkdown(report: Report) {
  const findings = sortFindings(report.findings);
  const config = headerLines(findings);
  const broken = brokenLinks(report);
  const scores = [
    ...categories.map(
      ([key, label]) => `${label}: ${report.categoryScores?.[key] ?? "N/A"}`,
    ),
    ...metricLines(report),
  ];
  const issues = findings.map((item) =>
    [
      `### ${item.severity.toUpperCase()}: ${item.title}`,
      pointsLabel(item) && `Score impact: ${pointsLabel(item)}`,
      item.explanation,
      `Evidence: ${item.evidence}`,
      `How to fix: ${fixText(item)}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  );

  return `${[
    `# ${report.pageTitle || new URL(report.url).hostname}`,
    report.url,
    report.expiresAt
      ? `This report expires on ${expiryDate(report.expiresAt)}.`
      : "",
    `Overall score: ${report.score ?? "N/A"} / 100`,
    plainSummary(report),
    report.summary,
    `## Scores\n\n${scores.map((line) => `- ${line}`).join("\n")}`,
    ...notes(report),
    "## Issues",
    ...(issues.length > 0 ? issues : ["No issues found."]),
    config.length > 0
      ? `## Security headers config\n\n${cspWarning}\n\n\`\`\`\n${config.join("\n")}\n\`\`\``
      : "",
    report.links
      ? [
          `## Links\n\n${report.links.checked} of ${report.links.total} links checked.`,
          broken.length > 0
            ? `${broken.length} broken ${broken.length === 1 ? "link" : "links"}:\n\n${broken.map((item) => `- ${item.url}`).join("\n")}`
            : "No broken links found.",
          `All checked links:\n\n${report.links.items.map((item) => `- ${item.state}: ${item.url}`).join("\n")}`,
        ].join("\n\n")
      : "",
  ]
    .filter(Boolean)
    .join("\n\n")}\n`;
}
