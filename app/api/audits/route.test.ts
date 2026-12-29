import { describe, expect, it, vi } from "vitest";

import { insertAudit } from "../../../db/audits";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("../../../db/audits", () => ({
  insertAudit: vi.fn(async () => "new-id"),
  insertFindings: vi.fn(),
  updateRunning: vi.fn(),
}));

const submit = (url: string) =>
  POST(
    new Request("http://test/api/audits", {
      method: "POST",
      body: JSON.stringify({ url }),
    }),
  );

describe("POST /api/audits", () => {
  it("returns the id of a new audit", async () => {
    const response = await submit(" https://example.com ");

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "new-id" });
    expect(insertAudit).toHaveBeenCalledWith("https://example.com");
  });

  it.each([
    ["example.com", "Start the address with http:// or https://."],
    ["http://localhost", "Internal addresses cannot be audited."],
  ])("explains why %s is rejected", async (url, error) => {
    const response = await submit(url);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
  });
});
