import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { checkPageSpeed } from "./pagespeed";

vi.mock("server-only", () => ({}));

const page = new URL("https://example.com");
const none = { performance: null, accessibility: null, metrics: null };
const request = vi.fn();

const answer = (accessibility: number | null = 0.9) =>
  Response.json({
    lighthouseResult: {
      categories: {
        performance: { score: 0.57 },
        accessibility: { score: accessibility },
      },
      audits: {
        "largest-contentful-paint": { numericValue: 4200 },
        "cumulative-layout-shift": { numericValue: 0.05 },
        "total-blocking-time": { numericValue: 300 },
        "image-alt": { score: 0 },
        label: { score: null },
      },
    },
  });

describe("checkPageSpeed", () => {
  beforeEach(() => {
    vi.stubEnv("PAGESPEED_API_KEY", "secret-key");
    vi.stubGlobal("fetch", request);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    request.mockReset();
  });

  it("returns mobile scores, metrics and findings", async () => {
    request.mockResolvedValueOnce(answer());
    const { result, findings } = await checkPageSpeed(page);

    expect(result).toEqual({
      performance: 57,
      accessibility: 90,
      metrics: { lcp: 4200, cls: 0.05, tbt: 300 },
    });
    expect(findings.map((item) => [item.category, item.severity])).toEqual([
      ["performance", "high"],
      ["performance", "medium"],
      ["accessibility", "high"],
    ]);
    const sent = request.mock.calls[0][0] as URL;
    expect(sent.searchParams.get("strategy")).toBe("mobile");
    expect(sent.searchParams.getAll("category")).toEqual([
      "performance",
      "accessibility",
    ]);
  });

  it.each([
    [
      "an HTTP error",
      () => request.mockResolvedValueOnce(new Response("", { status: 429 })),
    ],
    ["a missing score", () => request.mockResolvedValueOnce(answer(null))],
    ["a timeout", () => request.mockRejectedValueOnce(new Error("timeout"))],
  ])("is N/A on %s", async (_, arrange) => {
    arrange();

    expect(await checkPageSpeed(page)).toEqual({ result: none, findings: [] });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(
      "secret-key",
    );
  });

  it("is N/A without a key and sends nothing", async () => {
    vi.stubEnv("PAGESPEED_API_KEY", "");

    expect((await checkPageSpeed(page)).result).toEqual(none);
    expect(request).not.toHaveBeenCalled();
  });
});
