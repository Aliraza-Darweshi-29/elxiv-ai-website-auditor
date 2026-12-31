import { describe, expect, it, vi } from "vitest";

import { deleteExpired } from "../../../../db/audits";

import { GET } from "./route";

vi.mock("../../../../db/audits", () => ({ deleteExpired: vi.fn() }));

function call(token: string) {
  return GET(
    new Request("http://test", {
      headers: { authorization: `Bearer ${token}` },
    }),
  );
}

describe("GET /api/cron/cleanup", () => {
  it("runs only with the cron secret", async () => {
    vi.stubEnv("CRON_SECRET", "right");

    expect((await call("wrong")).status).toBe(401);
    expect(deleteExpired).not.toHaveBeenCalled();
    expect((await call("right")).status).toBe(200);
    expect(deleteExpired).toHaveBeenCalled();
  });
});
