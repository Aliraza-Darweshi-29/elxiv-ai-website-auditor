import type { IncomingHttpHeaders } from "node:http";
import { load } from "cheerio";
import type { Finding } from "./title";

const finding = (
  severity: Finding["severity"],
  title: string,
  evidence: string,
  fix: string,
): Finding => ({ category: "seo", severity, title, evidence, fix });

export function checkSeo(html: string, headers: IncomingHttpHeaders = {}) {
  const $ = load(html);
  const findings: Finding[] = [];

  const description = $('meta[name="description" i]').attr("content")?.trim();
  const headings = $("h1").length;
  const canonical = $('link[rel="canonical" i]').attr("href")?.trim();
  const robots = [
    $('meta[name="robots" i]').attr("content"),
    headers["x-robots-tag"],
  ].join(" ");

  if (/noindex/i.test(robots)) {
    findings.push(
      finding(
        "critical",
        "Page is hidden from search engines",
        "A noindex rule was found.",
        "Remove noindex if this page should appear in search results.",
      ),
    );
  }

  if (!description) {
    findings.push(
      finding(
        "medium",
        "Page has no meta description",
        "No meta description text was found.",
        'Add <meta name="description" content="..."> with a short summary.',
      ),
    );
  }

  if (headings === 0) {
    findings.push(
      finding(
        "medium",
        "Page has no main heading",
        "No <h1> was found.",
        "Add one <h1> that says what the page is about.",
      ),
    );
  } else if (headings > 1) {
    findings.push(
      finding(
        "low",
        "Page has several main headings",
        `${headings} <h1> elements were found.`,
        "Keep one <h1> and use <h2> for the other headings.",
      ),
    );
  }

  if (!canonical) {
    findings.push(
      finding(
        "low",
        "Page has no canonical link",
        'No <link rel="canonical"> was found.',
        "Add a canonical link with the preferred address of this page.",
      ),
    );
  }

  return findings;
}
