import { load } from "cheerio";
import type { Finding } from "./title";

const finding = (
  severity: Finding["severity"],
  title: string,
  evidence: string,
  fix: string,
): Finding => ({ category: "structure", severity, title, evidence, fix });

export function checkStructure(html: string) {
  const $ = load(html);
  const findings: Finding[] = [];

  if (!/^\s*(<!--[\s\S]*?-->\s*)*<!doctype html>/i.test(html)) {
    findings.push(
      finding(
        "medium",
        "Page has no HTML5 doctype",
        "The document does not start with <!DOCTYPE html>.",
        "Add <!DOCTYPE html> as the first line.",
      ),
    );
  }

  const ids = $("[id]")
    .map((_, element) => $(element).attr("id"))
    .get();
  const repeated = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];

  if (repeated.length > 0) {
    findings.push(
      finding(
        "medium",
        "Page repeats element ids",
        `Repeated ids: ${repeated.slice(0, 5).join(", ")}`,
        "Give every element its own id.",
      ),
    );
  }

  if ($('main, [role="main"]').length === 0) {
    findings.push(
      finding(
        "low",
        "Page has no main landmark",
        "No <main> element was found.",
        "Wrap the main content in <main>.",
      ),
    );
  }

  const images = $("img").toArray();
  const unsized = images.filter((image) => {
    const { width, height, "data-nimg": nextImage } = image.attribs;
    return nextImage !== "fill" && !(width && height);
  });

  if (unsized.length > 0) {
    findings.push(
      finding(
        "low",
        "Images have no set size",
        `${unsized.length} of ${images.length} images lack width or height.`,
        "Set width and height so the page does not jump while loading.",
      ),
    );
  }

  const oldFormat = images.filter((image) =>
    /\.(jpe?g|png|gif)(\?|$)/i.test(image.attribs.src ?? ""),
  );

  if (oldFormat.length > 0) {
    findings.push(
      finding(
        "low",
        "Images use older formats",
        `${oldFormat.length} of ${images.length} images are JPEG, PNG or GIF.`,
        "Serve images as WebP or AVIF to make the page lighter.",
      ),
    );
  }

  return findings;
}
