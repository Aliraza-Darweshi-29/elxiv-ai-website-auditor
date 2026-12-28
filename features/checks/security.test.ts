import { describe, expect, it } from "vitest";
import { checkSecurity } from "./security";

const good = {
  "strict-transport-security": "max-age=31536000",
  "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

const titles = (url: string, headers = {}) =>
  checkSecurity(new URL(url), headers).map((finding) => finding.title);

describe("checkSecurity", () => {
  it("finds nothing on a well configured page", () => {
    expect(titles("https://example.com", good)).toEqual([]);
  });

  it("reports every missing header", () => {
    expect(titles("https://example.com")).toHaveLength(5);
  });

  it("reports plain HTTP", () => {
    expect(titles("http://example.com", good)).toEqual([
      "Page does not use HTTPS",
    ]);
  });
});
