import { z } from "zod";

import { findAudit, updateRunning } from "../../../../../db/audits";

export async function POST(
  _request: Request,
  { params }: RouteContext<"/api/audits/[id]/cancel">,
) {
  const { id } = await params;

  try {
    const audit = z.uuid().safeParse(id).success
      ? await findAudit(id)
      : undefined;

    if (!audit) {
      return Response.json({ error: "Report not found." }, { status: 404 });
    }

    const changed = await updateRunning(id, { status: "cancelled" });

    if (changed.length === 0) {
      return Response.json(
        { error: "This audit has already finished." },
        { status: 409 },
      );
    }

    return Response.json({ status: "cancelled" });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
