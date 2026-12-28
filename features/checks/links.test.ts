import { describe, expect, it } from "vitest";
import { checkLinks, findLinks, type LinkResult } from "./links";

const page = new URL("https://example.com/blog/");

describe("findLinks", () => {
  it("returns unique web links as full addresses", () => {
    const html = `
      <a href="post">1</a>
      <a href="post#top">2</a>
      <a href="/about">3</a>
      <a href="mailto:a@b.com">4</a>`;

    expect(findLinks(html, page)).toEqual([
      "https://example.com/blog/post",
      "https://example.com/about",
    ]);
  });
});

describe("checkLinks", () => {
  const ok = async (url: string): Promise<LinkResult> => ({
    url,
    state: url.endsWith("/gone") ? "broken" : "ok",
  });

  it("reports broken links", async () => {
    const html = '<a href="/gone">a</a><a href="/here">b</a>';
    const { links, findings } = await checkLinks(html, page, ok);

    expect(links.checked).toBe(2);
    expect(findings[0].evidence).toContain("1 broken. Checked 2 of 2");
  });

  it("checks at most 50 links", async () => {
    const html = Array.from(
      { length: 60 },
      (_, i) => `<a href="/${i}">x</a>`,
    ).join("");
    const { links, findings } = await checkLinks(html, page, ok);

    expect(links).toMatchObject({ total: 60, checked: 50 });
    expect(findings).toEqual([]);
  });
});
