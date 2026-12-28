import { describe, expect, it } from "vitest";
import { checkStructure } from "./structure";

const titles = (html: string) =>
  checkStructure(html).map((finding) => finding.title);

const page = (body: string) => `<!DOCTYPE html><main>${body}</main>`;

describe("checkStructure", () => {
  it("finds nothing on a well built page", () => {
    expect(titles(page('<img src="a.webp" width="10" height="10">'))).toEqual(
      [],
    );
  });

  it("reports a missing doctype and main", () => {
    expect(titles("<p>Hi</p>")).toEqual([
      "Page has no HTML5 doctype",
      "Page has no main landmark",
    ]);
  });

  it("reports repeated ids", () => {
    expect(titles(page('<p id="a"></p><p id="a"></p>'))).toEqual([
      "Page repeats element ids",
    ]);
  });

  it("reports unsized and old format images", () => {
    expect(titles(page('<img src="photo.JPG?v=2">'))).toEqual([
      "Images have no set size",
      "Images use older formats",
    ]);
  });
});
