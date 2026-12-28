import { beforeEach, describe, expect, it, vi } from "vitest";

import { insertFindings, updateRunning } from "../../db/audits";
import { fetchPage } from "../fetch/fetchPage";
import { runAudit } from "./runAudit";

vi.mock("../../db/audits", () => ({
  insertFindings: vi.fn(),
  updateRunning: vi.fn(),
}));
vi.mock("../fetch/fetchPage", async (original) => ({
  ...(await original<typeof import("../fetch/fetchPage")>()),
  fetchPage: vi.fn(),
}));

const answer = (status: number, html: string) =>
  vi.mocked(fetchPage).mockResolvedValueOnce({
    status,
    html,
    url: new URL("https://example.com"),
  } as Awaited<ReturnType<typeof fetchPage>>);

const run = () => runAudit("id", "https://example.com");

describe("runAudit", () => {
  beforeEach(() => vi.clearAllMocks());

  it("saves the findings and completes", async () => {
    answer(200, "<head></head>");
    await run();

    expect(insertFindings).toHaveBeenCalledWith(
      "id",
      expect.arrayContaining([
        expect.objectContaining({ title: "Page has no title" }),
        expect.objectContaining({ title: "Page has no main heading" }),
      ]),
    );
    expect(updateRunning).toHaveBeenLastCalledWith("id", {
      status: "completed",
      pageTitle: "",
      links: { total: 0, checked: 0, items: [] },
    });
  });

  it("fails when the site returns an error", async () => {
    answer(404, "");
    await run();

    expect(updateRunning).toHaveBeenLastCalledWith("id", {
      status: "failed",
      error: "HTTP_404",
    });
  });

  it("fails when the site cannot be reached", async () => {
    vi.mocked(fetchPage).mockRejectedValueOnce(new Error("UNREACHABLE"));
    await run();

    expect(updateRunning).toHaveBeenLastCalledWith("id", {
      status: "failed",
      error: "UNREACHABLE",
    });
  });
});
