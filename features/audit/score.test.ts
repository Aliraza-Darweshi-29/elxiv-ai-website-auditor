import { describe, expect, it, vi } from "vitest";

import { checkSecurity } from "../checks/security";
import { checkSeo } from "../checks/seo";
import { checkStructure } from "../checks/structure";
import type { Finding } from "../checks/title";
import { scoreAudit } from "./score";

vi.mock("server-only", () => ({}));

const speed = { performance: 80, accessibility: 90, metrics: null };
const noSpeed = { performance: null, accessibility: null, metrics: null };

function found(
  category: Finding["category"],
  severity: Finding["severity"],
): Finding {
  return { category, severity, title: "", evidence: "", fix: "" };
}

describe("scoreAudit", () => {
  it("subtracts a penalty for each finding in its own category", () => {
    const { score, categoryScores } = scoreAudit(
      [
        found("seo", "critical"),
        found("seo", "high"),
        found("security", "medium"),
        found("security", "low"),
        // Lighthouse categories keep the Lighthouse score.
        found("performance", "high"),
      ],
      speed,
    );

    expect(categoryScores).toEqual({
      ...speed,
      seo: 52,
      security: 85,
      links: 100,
      structure: 100,
    });
    // (80 + 90 + 52 + 85 + 100 + 100) / 6
    expect(score).toBe(85);
  });

  it("never goes below zero", () => {
    const findings = Array.from({ length: 4 }, () => found("seo", "critical"));

    expect(scoreAudit(findings, speed).categoryScores.seo).toBe(0);
  });

  it("averages only completed categories", () => {
    const { score, categoryScores } = scoreAudit(
      [found("links", "medium")],
      noSpeed,
    );

    expect(categoryScores.performance).toBeNull();
    // (100 + 100 + 90 + 100) / 4, rounded
    expect(score).toBe(98);
  });

  it("gives an unchanged page the same scores", () => {
    const html = "<html><body><img src='a.jpg'></body></html>";
    function run() {
      const findings = [
        ...checkSeo(html, {}),
        ...checkSecurity(new URL("https://example.com"), {}),
        ...checkStructure(html),
      ];

      return scoreAudit(findings, noSpeed);
    }

    expect(run()).toEqual(run());
  });
});
