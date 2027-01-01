import type { PageSpeed } from "../checks/pagespeed";
import type { Finding } from "../checks/title";

export type CategoryScores = PageSpeed & {
  seo: number;
  security: number;
  links: number;
  structure: number;
};

const penalties: Record<Finding["severity"], number> = {
  critical: 30,
  high: 18,
  medium: 10,
  low: 5,
};

// Performance and Accessibility use Lighthouse scores, so nothing is deducted.
export function pointsLabel({ category, severity }: Finding) {
  return category === "performance" || category === "accessibility"
    ? ""
    : `-${penalties[severity]} points`;
}

function scoreCategory(findings: Finding[], category: Finding["category"]) {
  const score = findings
    .filter((finding) => finding.category === category)
    .reduce((total, finding) => total - penalties[finding.severity], 100);

  return Math.max(0, score);
}

export function scoreAudit(findings: Finding[], speed: PageSpeed) {
  const categoryScores: CategoryScores = {
    ...speed,
    seo: scoreCategory(findings, "seo"),
    security: scoreCategory(findings, "security"),
    links: scoreCategory(findings, "links"),
    structure: scoreCategory(findings, "structure"),
  };

  // An incomplete category (null) is left out of the average.
  const completed = [
    categoryScores.performance,
    categoryScores.accessibility,
    categoryScores.seo,
    categoryScores.security,
    categoryScores.links,
    categoryScores.structure,
  ].filter((value) => value !== null);
  const score = Math.round(
    completed.reduce((sum, value) => sum + value, 0) / completed.length,
  );

  return { score, categoryScores };
}
