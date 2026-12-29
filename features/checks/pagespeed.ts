import "server-only";
import { z } from "zod";
import type { Finding } from "./title";

const ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
// Must stay well below the 120-second audit deadline.
const TIMEOUT_MS = 60_000;

const score = z.object({ score: z.number().min(0).max(1) });
const metric = z.object({ numericValue: z.number().nonnegative() });
const check = z.object({ score: z.number().nullable() }).optional();

const schema = z.object({
  lighthouseResult: z.object({
    categories: z.object({ performance: score, accessibility: score }),
    audits: z.object({
      "largest-contentful-paint": metric,
      "cumulative-layout-shift": metric,
      "total-blocking-time": metric,
      "image-alt": check,
      label: check,
      "color-contrast": check,
      "html-has-lang": check,
    }),
  }),
});

export type PageSpeed = {
  performance: number | null;
  accessibility: number | null;
  // LCP and TBT are in milliseconds. CLS has no unit.
  metrics: { lcp: number; cls: number; tbt: number } | null;
};

const unavailable: PageSpeed = {
  performance: null,
  accessibility: null,
  metrics: null,
};

const speedRules = [
  {
    key: "lcp",
    title: "Main content loads slowly (LCP)",
    good: 2500,
    poor: 4000,
    show: (value: number) => `${(value / 1000).toFixed(1)} s (good: 2.5 s)`,
    fix: "Optimize the largest image or text block and reduce render-blocking files.",
  },
  {
    key: "cls",
    title: "Layout shifts while loading (CLS)",
    good: 0.1,
    poor: 0.25,
    show: (value: number) => `${value.toFixed(2)} (good: 0.1)`,
    fix: "Set image and embed dimensions and reserve space for late content.",
  },
  {
    key: "tbt",
    title: "Page is blocked by scripts (TBT)",
    good: 200,
    poor: 600,
    show: (value: number) => `${Math.round(value)} ms (good: 200 ms)`,
    fix: "Reduce, split or delay JavaScript.",
  },
] as const;

const accessibilityRules = [
  {
    id: "image-alt",
    severity: "high",
    title: "Images are missing alternative text",
    fix: "Add alt text to images. Use an empty alt for decorative ones.",
  },
  {
    id: "label",
    severity: "high",
    title: "Form fields are missing labels",
    fix: "Connect a visible or accessible label to every form field.",
  },
  {
    id: "color-contrast",
    severity: "medium",
    title: "Text contrast is too low",
    fix: "Increase the contrast between text and background (WCAG AA).",
  },
  {
    id: "html-has-lang",
    severity: "medium",
    title: "Page language is not set",
    fix: 'Add a lang attribute to <html>, for example lang="en".',
  },
] as const;

export async function checkPageSpeed(pageUrl: URL) {
  const failed = { result: unavailable, findings: [] as Finding[] };
  const key = process.env.PAGESPEED_API_KEY;

  if (!key) {
    console.error("PageSpeed: PAGESPEED_API_KEY is not set.");
    return failed;
  }

  const request = new URL(ENDPOINT);
  request.searchParams.set("url", pageUrl.href);
  request.searchParams.set("strategy", "mobile");
  request.searchParams.append("category", "performance");
  request.searchParams.append("category", "accessibility");
  request.searchParams.set("key", key);

  try {
    const response = await fetch(request, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });

    // Only the status is logged: the request URL holds the key.
    if (!response.ok) {
      console.error(`PageSpeed: HTTP ${response.status}`);
      return failed;
    }

    const { categories, audits } = schema.parse(
      await response.json(),
    ).lighthouseResult;
    const metrics = {
      lcp: audits["largest-contentful-paint"].numericValue,
      cls: audits["cumulative-layout-shift"].numericValue,
      tbt: audits["total-blocking-time"].numericValue,
    };
    const findings: Finding[] = [];

    for (const rule of speedRules) {
      const value = metrics[rule.key];
      if (value <= rule.good) continue;

      findings.push({
        category: "performance",
        severity: value > rule.poor ? "high" : "medium",
        title: rule.title,
        evidence: rule.show(value),
        fix: rule.fix,
      });
    }

    for (const rule of accessibilityRules) {
      if (audits[rule.id]?.score !== 0) continue;

      findings.push({
        category: "accessibility",
        severity: rule.severity,
        title: rule.title,
        evidence: `Lighthouse audit "${rule.id}" failed.`,
        fix: rule.fix,
      });
    }

    const result: PageSpeed = {
      performance: Math.round(categories.performance.score * 100),
      accessibility: Math.round(categories.accessibility.score * 100),
      metrics,
    };

    return { result, findings };
  } catch (error) {
    console.error(
      `PageSpeed: ${error instanceof Error ? error.name : "unknown error"}`,
    );
    return failed;
  }
}
