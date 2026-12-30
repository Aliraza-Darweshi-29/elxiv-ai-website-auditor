import { describe, expect, it, vi } from "vitest";

import { findAudit, updateRunning } from "../../../../db/audits";

import { GET } from "./route";

vi.mock("../../../../db/audits", () => ({
  findAudit: vi.fn(),
  listFindings: vi.fn(async () => []),
  updateRunning: vi.fn(),
}));

const id = "3f8b2c1e-9a4d-4e7b-8c2a-1d5f6a7b8c9d";

const audit = {
  id,
  url: "https://example.com",
  status: "failed",
  error: "TIMEOUT",
  ipHash: "secret",
  expiresAt: new Date(Date.now() + 60_000),
};

const read = (value = id) =>
  GET(new Request("http://test"), { params: Promise.resolve({ id: value }) });

const stored = (values: object) =>
  vi
    .mocked(findAudit)
    .mockResolvedValueOnce({ ...audit, ...values } as Awaited<
      ReturnType<typeof findAudit>
    >);

describe("GET /api/audits/[id]", () => {
  it("returns a clear failure without the IP hash", async () => {
    stored({});
    const body = await (await read()).json();

    expect(body.error).toBe("The site took too long to respond.");
    expect(JSON.stringify(body)).not.toContain("secret");
  });

  it.each(["nope", id])("answers 404 for %s", async (value) => {
    expect((await read(value)).status).toBe(404);
  });

  it("answers 410 for an expired report", async () => {
    stored({ expiresAt: new Date(0) });

    expect((await read()).status).toBe(410);
  });

  it("marks a stuck run as failed", async () => {
    stored({ status: "running", createdAt: new Date(0) });
    stored({ status: "failed", error: "STUCK" });
    const body = await (await read()).json();

    expect(updateRunning).toHaveBeenCalledWith(id, {
      status: "failed",
      error: "STUCK",
    });
    expect(body.error).toBe("The audit took too long. Please try again.");
  });

  it("returns the link results", async () => {
    const links = {
      total: 3,
      checked: 2,
      items: [{ url: "https://example.com/a", state: "broken" }],
    };
    stored({ status: "completed", links });
    const body = await (await read()).json();

    expect(body.links).toEqual(links);
  });

  it("leaves a recent run alone", async () => {
    vi.mocked(updateRunning).mockClear();
    stored({ status: "running", createdAt: new Date() });
    const body = await (await read()).json();

    expect(body.status).toBe("running");
    expect(updateRunning).not.toHaveBeenCalled();
  });
});
