import { describe, expect, it } from "vitest";

import { sortFindings } from "./display";
import { toJson, toMarkdown } from "./export";
import type { Report } from "./types";

const report: Report = {
  status: "completed",
  step: null,
  url: "https://example.com/",
  pageTitle: "Example",
  findings: [
    {
      category: "seo",
      severity: "low",
      title: "Page has no canonical link",
      evidence: "No canonical was found.",
      fix: "Add a canonical link.",
    },
    {
      category: "security",
      severity: "medium",
      title: "No referrer policy",
      evidence: "The Referrer-Policy header is missing.",
      fix: "Referrer-Policy: strict-origin-when-cross-origin",
    },
  ],
  score: 90,
  categoryScores: {
    performance: 100,
    accessibility: 100,
    seo: 95,
    security: 90,
    links: 100,
    structure: 100,
    metrics: { lcp: 1300, cls: 0, tbt: 20 },
  },
  summary: null,
  links: {
    total: 60,
    checked: 50,
    items: [
      { url: "https://example.com/a", state: "ok" },
      { url: "https://example.com/b", state: "broken" },
    ],
  },
  expiresAt: null,
};

const oldReport: Report = {
  ...report,
  score: null,
  categoryScores: null,
  links: null,
  findings: [],
};

describe("toMarkdown", () => {
  const text = toMarkdown(report);

  it("has the same content as the page", () => {
    expect(text).toContain("# Example");
    expect(text).toContain("Overall score: 90 / 100");
    expect(text).toContain("- SEO: 95");
    expect(text).toContain("- LCP: 1.3 s");
    expect(text).toContain("50 of 60 links checked.");
    expect(text).toContain("- https://example.com/b");
  });

  it("puts the most serious issue first", () => {
    expect(text.indexOf("MEDIUM: No referrer policy")).toBeLessThan(
      text.indexOf("LOW: Page has no canonical link"),
    );
  });

  it("merges header fixes into one config", () => {
    expect(text).toContain("Add the header from the security config below.");
    expect(text).toContain("Test the Content-Security-Policy header first.");
    expect(text.match(/Referrer-Policy: strict/g)).toHaveLength(1);
  });

  it("does not break on a report saved before scoring", () => {
    const old = toMarkdown(oldReport);

    expect(old).toContain("Overall score: N/A / 100");
    expect(old).toContain("No issues found.");
    expect(old).not.toContain("## Links");
  });
});

describe("toJson", () => {
  it("holds the same issues as the markdown, in the same order", () => {
    const data = JSON.parse(toJson(report));
    const titles = sortFindings(report.findings).map((item) => item.title);

    expect(data.findings.map((item: { title: string }) => item.title)).toEqual(
      titles,
    );
    expect(data.securityHeaders).toEqual([
      "Referrer-Policy: strict-origin-when-cross-origin",
    ]);
    expect(data.links.checked).toBe(50);
  });

  it("does not break on a report saved before scoring", () => {
    const data = JSON.parse(toJson(oldReport));

    expect(data.score).toBeNull();
    expect(data.links).toBeNull();
  });
});
