import { describe, expect, it, vi } from "vitest";

import { findAudit, updateRunning } from "../../../../../db/audits";

import { POST } from "./route";

vi.mock("../../../../../db/audits", () => ({
  findAudit: vi.fn(),
  updateRunning: vi.fn(),
}));

const id = "3f8b2c1e-9a4d-4e7b-8c2a-1d5f6a7b8c9d";

const cancel = (value = id) =>
  POST(new Request("http://test", { method: "POST" }), {
    params: Promise.resolve({ id: value }),
  });

const stored = (changed: { id: string }[]) => {
  vi.mocked(findAudit).mockResolvedValueOnce({ id } as Awaited<
    ReturnType<typeof findAudit>
  >);
  vi.mocked(updateRunning).mockResolvedValueOnce(
    changed as Awaited<ReturnType<typeof updateRunning>>,
  );
};

describe("POST /api/audits/[id]/cancel", () => {
  it("cancels a running audit", async () => {
    stored([{ id }]);
    const response = await cancel();

    expect(response.status).toBe(200);
    expect(updateRunning).toHaveBeenCalledWith(id, { status: "cancelled" });
  });

  it("answers 409 when the audit is no longer running", async () => {
    stored([]);

    expect((await cancel()).status).toBe(409);
  });

  it.each(["nope", id])("answers 404 for %s", async (value) => {
    expect((await cancel(value)).status).toBe(404);
  });
});
