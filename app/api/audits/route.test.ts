import { describe, expect, it, vi } from "vitest";

import { countAttempt, readQuota, reserveAudit } from "../../../db/limits";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("../../../db/audits", () => ({
  insertFindings: vi.fn(),
  updateRunning: vi.fn(),
}));
vi.mock("../../../db/limits", () => ({
  completeAudit: vi.fn(),
  countAttempt: vi.fn(async () => 1),
  readQuota: vi.fn(),
  reserveAudit: vi.fn(async () => "new-id"),
}));
vi.stubEnv("IP_HASH_SECRET", "test-secret");

function submit(url: string) {
  return POST(
    new Request("http://test/api/audits", {
      method: "POST",
      body: JSON.stringify({ url }),
    }),
  );
}

describe("POST /api/audits", () => {
  it("returns the id of a new audit", async () => {
    const response = await submit(" https://example.com ");

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "new-id" });
    expect(reserveAudit).toHaveBeenCalledWith(
      "https://example.com",
      expect.stringMatching(/^[0-9a-f]{64}$/),
    );
  });

  it.each([
    ["example.com", "Start the address with http:// or https://."],
    ["http://localhost", "Internal addresses cannot be audited."],
  ])("explains why %s is rejected", async (url, error) => {
    const response = await submit(url);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
  });

  it("stops after ten attempts, even for a bad address", async () => {
    vi.mocked(countAttempt).mockResolvedValueOnce(11);

    expect((await submit("nope")).status).toBe(429);
  });

  it.each([
    [3, 3, "You have used all 3 audits."],
    [0, 45, "The site has reached its daily limit"],
  ])("answers 429 when used is %i and %i", async (ip, site, message) => {
    const usage = { running: 0, resetAt: null };
    vi.mocked(reserveAudit).mockResolvedValueOnce(undefined);
    vi.mocked(readQuota).mockResolvedValueOnce({
      ip: { ...usage, used: ip },
      site: { ...usage, used: site },
    });
    const response = await submit("https://example.com");

    expect(response.status).toBe(429);
    expect((await response.json()).error).toContain(message);
  });
});
