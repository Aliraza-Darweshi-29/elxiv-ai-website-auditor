import { describe, expect, it } from "vitest";

import { fixText, headerLines, notes, plainSummary } from "./display";
import type { Report } from "./types";

const scores = {
  performance: 100,
  accessibility: 100,
  seo: 100,
  security: 100,
  links: 100,
  structure: 100,
  metrics: null,
};

const report: Report = {
  status: "completed",
  step: null,
  url: "https://example.com/",
  pageTitle: null,
  findings: [],
  score: 100,
  categoryScores: scores,
  summary: "Short text.",
  links: null,
  expiresAt: null,
};

describe("plainSummary", () => {
  it("says when there are no issues", () => {
    expect(plainSummary(report)).toBe(
      "This page scored 100 out of 100 and is in good shape. No issues were found.",
    );
  });

  it("names the weakest area", () => {
    const text = plainSummary({
      ...report,
      score: 80,
      categoryScores: { ...scores, security: 60 },
      findings: [
        {
          category: "security",
          severity: "high",
          title: "t",
          evidence: "e",
          fix: "f",
        },
      ],
    });

    expect(text).toContain("We found 1 issue (1 high).");
    expect(text).toContain("The weakest area is Security.");
  });

  it("copes with a report that has no scores", () => {
    expect(plainSummary({ ...report, score: null, categoryScores: null })).toBe(
      "There is not enough data for an overall score. No issues were found.",
    );
  });
});

describe("notes", () => {
  it("explains N/A and a missing AI text", () => {
    expect(
      notes({ ...report, categoryScores: null, summary: null }),
    ).toHaveLength(2);
    expect(notes(report)).toEqual([]);
  });
});

describe("header fixes", () => {
  const item = {
    category: "security",
    severity: "medium",
    title: "t",
    evidence: "e",
    fix: "Test first, it can break the site: Content-Security-Policy-Report-Only: default-src 'self'",
  } as const;

  it("finds the header line inside the fix text", () => {
    expect(headerLines([item])).toEqual([
      "Content-Security-Policy-Report-Only: default-src 'self'",
    ]);
    expect(fixText(item)).toBe(
      "Add the header from the security config below.",
    );
  });

  it("leaves other fixes alone", () => {
    const other = { ...item, category: "seo", fix: "Add a title." } as const;

    expect(headerLines([other])).toEqual([]);
    expect(fixText(other)).toBe("Add a title.");
  });
});
