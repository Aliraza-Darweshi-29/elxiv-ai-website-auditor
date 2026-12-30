import { after } from "next/server";
import { z } from "zod";

import { countAttempt, readQuota, reserveAudit } from "../../../db/limits";
import { runAudit } from "../../../features/audit/runAudit";
import { fetchMessages } from "../../../features/fetch/fetchPage";
import { validateUrl } from "../../../features/fetch/validateUrl";
import {
  clientHash,
  MAX_ATTEMPTS,
  quotaMessage,
} from "../../../features/limits/rules";

const input = z.object({ url: z.string().trim().max(2048) });

export async function POST(request: Request) {
  try {
    const ipHash = clientHash(request);

    // Counted before validation, so rejected addresses are attempts too.
    if ((await countAttempt(ipHash)) > MAX_ATTEMPTS) {
      return Response.json(
        { error: "Too many attempts. Please try again in an hour." },
        { status: 429 },
      );
    }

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

    const id = await reserveAudit(url, ipHash);

    if (!id) {
      return Response.json(
        { error: quotaMessage(await readQuota(ipHash)) },
        { status: 429 },
      );
    }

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
