import { describe, expect, it } from "vitest";
import { checkSeo } from "./seo";

const good = `
  <head>
    <meta name="description" content="A shop">
    <link rel="canonical" href="https://example.com/">
  </head>
  <body><h1>Shop</h1></body>`;

const titles = (html: string, headers = {}) =>
  checkSeo(html, headers).map((finding) => finding.title);

describe("checkSeo", () => {
  it("finds nothing on a good page", () => {
    expect(titles(good)).toEqual([]);
  });

  it("reports missing description, heading and canonical", () => {
    expect(titles("<head></head>")).toEqual([
      "Page has no meta description",
      "Page has no main heading",
      "Page has no canonical link",
    ]);
  });

  it("reports several main headings", () => {
    expect(titles(good + "<h1>Again</h1>")).toEqual([
      "Page has several main headings",
    ]);
  });

  it.each([
    [good + '<meta name="robots" content="NOINDEX">', {}],
    [good, { "x-robots-tag": "noindex" }],
  ])("reports a page hidden from search engines", (html, headers) => {
    expect(titles(html, headers)).toEqual([
      "Page is hidden from search engines",
    ]);
  });
});
