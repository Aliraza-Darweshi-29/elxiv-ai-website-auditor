import type { IncomingHttpHeaders } from "node:http";
import type { Finding } from "./title";

const finding = (
  severity: Finding["severity"],
  title: string,
  evidence: string,
  fix: string,
): Finding => ({ category: "security", severity, title, evidence, fix });

export function checkSecurity(url: URL, headers: IncomingHttpHeaders = {}) {
  const findings: Finding[] = [];
  const csp = headers["content-security-policy"] ?? "";
  const secure = url.protocol === "https:";

  if (!secure) {
    findings.push(
      finding(
        "high",
        "Page does not use HTTPS",
        `The page was served from ${url.protocol}//${url.host}.`,
        "Install a certificate and redirect all HTTP traffic to HTTPS.",
      ),
    );
  }

  if (secure && !headers["strict-transport-security"]) {
    findings.push(
      finding(
        "medium",
        "HTTPS is not enforced by the browser",
        "The Strict-Transport-Security header is missing.",
        "Strict-Transport-Security: max-age=31536000",
      ),
    );
  }

  if (!csp) {
    findings.push(
      finding(
        "medium",
        "No content security policy",
        headers["content-security-policy-report-only"]
          ? "Only Content-Security-Policy-Report-Only was found. It reports problems but blocks nothing."
          : "The Content-Security-Policy header is missing.",
        "Test first, it can break the site: Content-Security-Policy-Report-Only: default-src 'self'",
      ),
    );
  }

  if (!headers["x-frame-options"] && !csp.includes("frame-ancestors")) {
    findings.push(
      finding(
        "medium",
        "Page can be embedded by other sites",
        "No X-Frame-Options header or frame-ancestors rule was found.",
        "X-Frame-Options: SAMEORIGIN",
      ),
    );
  }

  if (headers["x-content-type-options"] !== "nosniff") {
    findings.push(
      finding(
        "low",
        "Browser may guess file types",
        "The X-Content-Type-Options header is not set to nosniff.",
        "X-Content-Type-Options: nosniff",
      ),
    );
  }

  if (!headers["referrer-policy"]) {
    findings.push(
      finding(
        "low",
        "No referrer policy",
        "The Referrer-Policy header is missing.",
        "Referrer-Policy: strict-origin-when-cross-origin",
      ),
    );
  }

  return findings;
}
