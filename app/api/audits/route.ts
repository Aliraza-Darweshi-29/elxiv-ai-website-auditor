import { after } from "next/server";
import { z } from "zod";

import { insertAudit } from "../../../db/audits";
import { runAudit } from "../../../features/audit/runAudit";
import { fetchMessages } from "../../../features/fetch/fetchPage";
import { validateUrl } from "../../../features/fetch/validateUrl";

const input = z.object({ url: z.string().trim().max(2048) });

export async function POST(request: Request) {
  const body = input.safeParse(await request.json().catch(() => null));

  if (!body.success) {
    return Response.json({ error: fetchMessages.MALFORMED }, { status: 400 });
  }

  const { url } = body.data;
  const checked = validateUrl(url);

  if (!checked.ok) {
    return Response.json(
      { error: fetchMessages[checked.error] },
      { status: 400 },
    );
  }

  try {
    const id = await insertAudit(url);
    after(() => runAudit(id, url));

    return Response.json({ id }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
