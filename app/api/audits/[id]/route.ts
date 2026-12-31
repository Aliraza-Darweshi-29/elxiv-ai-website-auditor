import { z } from "zod";

import { findAudit, listFindings, updateRunning } from "../../../../db/audits";
import { errorMessage } from "../../../../features/audit/errorMessage";
import { DEADLINE_MS } from "../../../../features/limits/rules";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/audits/[id]">,
) {
  const { id } = await params;

  try {
    // Postgres throws on a malformed uuid, which is just an unknown report.
    let audit = z.uuid().safeParse(id).success
      ? await findAudit(id)
      : undefined;

    if (!audit) {
      return Response.json({ error: "Report not found." }, { status: 404 });
    }

    if (!audit.url || (audit.expiresAt && audit.expiresAt < new Date())) {
      return Response.json(
        { error: "This report has expired." },
        { status: 410 },
      );
    }

    // A run that was killed cannot mark itself failed, so the reader does it.
    if (
      audit.status === "running" &&
      audit.createdAt &&
      Date.now() - audit.createdAt.getTime() > DEADLINE_MS
    ) {
      await updateRunning(audit.id, { status: "failed", error: "STUCK" });
      // Read again in case the run finished in the meantime.
      audit = (await findAudit(audit.id))!;
    }

    const items =
      audit.status === "completed" ? await listFindings(audit.id) : [];

    return Response.json({
      status: audit.status,
      step: audit.step,
      url: audit.url,
      pageTitle: audit.pageTitle,
      score: audit.score,
      categoryScores: audit.categoryScores,
      links: audit.links,
      summary: audit.summary,
      error: audit.status === "failed" ? errorMessage(audit.error) : undefined,
      findings: items.map(
        ({ category, severity, title, evidence, fix, explanation }) => ({
          category,
          severity,
          title,
          evidence,
          fix,
          explanation,
        }),
      ),
      expiresAt: audit.expiresAt,
    });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
