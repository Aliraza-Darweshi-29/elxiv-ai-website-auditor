import { readQuota } from "../../../db/limits";
import {
  clientHash,
  IP_MAX,
  SITE_MAX,
  type Usage,
} from "../../../features/limits/rules";

function summary(max: number, { used, running, resetAt }: Usage) {
  return { max, remaining: Math.max(0, max - used - running), resetAt };
}

export async function GET(request: Request) {
  const ipHash = clientHash(request);

  try {
    const { ip, site } = await readQuota(ipHash);

    return Response.json({
      ip: summary(IP_MAX, ip),
      site: summary(SITE_MAX, site),
    });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
