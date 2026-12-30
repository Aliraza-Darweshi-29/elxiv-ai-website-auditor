import { deleteExpired } from "../../../../db/audits";

export async function GET(request: Request) {
  // The header is read first so the response is never prerendered at build time.
  const token = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || token !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  await deleteExpired();

  return Response.json({ ok: true });
}
