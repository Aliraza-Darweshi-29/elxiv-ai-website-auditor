import { z } from "zod";

import { findAudit, listFindings } from "../../../../db/audits";
import { errorMessage } from "../../../../features/audit/errorMessage";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/audits/[id]">,
) {
  const { id } = await params;

  try {
    // Postgres throws on a malformed uuid, which is just an unknown report.
    const audit = z.uuid().safeParse(id).success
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

    const items =
      audit.status === "completed" ? await listFindings(audit.id) : [];

    return Response.json({
      status: audit.status,
      step: audit.step,
      url: audit.url,
      pageTitle: audit.pageTitle,
      error: audit.status === "failed" ? errorMessage(audit.error) : undefined,
      findings: items.map(({ category, severity, title, evidence, fix }) => ({
        category,
        severity,
        title,
        evidence,
        fix,
      })),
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
