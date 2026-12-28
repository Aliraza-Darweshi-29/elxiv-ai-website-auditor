import type { IncomingMessage } from "node:http";
import { load } from "cheerio";
import { followRedirects, sendRequest } from "../fetch/followRedirects";
import type { Finding } from "./title";

const MAX_LINKS = 50;
const AT_A_TIME = 5;
const TIMEOUT_MS = 5_000;

export type LinkResult = {
  url: string;
  state: "ok" | "broken" | "unverified";
};

export function findLinks(html: string, pageUrl: URL) {
  const $ = load(html);
  const links = new Set<string>();

  $("a[href]").each((_, element) => {
    const href = $(element).attr("href") ?? "";
    if (!URL.canParse(href, pageUrl)) return;

    const link = new URL(href, pageUrl);
    link.hash = "";
    if (/^https?:$/.test(link.protocol)) links.add(link.href);
  });

  return [...links];
}

async function testLink(url: string): Promise<LinkResult> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  try {
    const { response } = await followRedirects<IncomingMessage>(url, (next) =>
      sendRequest(next, signal),
    );
    response.destroy();
    const code = response.statusCode ?? 0;

    if (code === 404 || code === 410 || code >= 500) {
      return { url, state: "broken" };
    }
    // Other errors often mean the site blocks automated requests.
    return { url, state: code >= 400 ? "unverified" : "ok" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const blocked = message === "PRIVATE_ADDRESS" || signal.aborted;

    return { url, state: blocked ? "unverified" : "broken" };
  }
}

export async function checkLinks(html: string, pageUrl: URL, test = testLink) {
  const all = findLinks(html, pageUrl);
  const selected = all.slice(0, MAX_LINKS);
  const items: LinkResult[] = [];

  for (let i = 0; i < selected.length; i += AT_A_TIME) {
    const group = selected.slice(i, i + AT_A_TIME);
    items.push(...(await Promise.all(group.map((url) => test(url)))));
  }

  const broken = items.filter((item) => item.state === "broken");
  const findings: Finding[] = [];

  if (broken.length > 0) {
    const examples = broken.slice(0, 5).map((item) => item.url);

    findings.push({
      category: "links",
      severity: "medium",
      title: "Page has broken links",
      evidence: `${broken.length} broken. Checked ${items.length} of ${all.length}: ${examples.join(", ")}`,
      fix: "Update or remove these links.",
    });
  }

  return {
    links: { total: all.length, checked: items.length, items },
    findings,
  };
}
