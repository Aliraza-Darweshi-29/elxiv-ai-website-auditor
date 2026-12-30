import { createHmac } from "node:crypto";

export const IP_MAX = 3;
export const SITE_MAX = 45;
export const MAX_ATTEMPTS = 10;
export const DEADLINE_MS = 120_000;

export type Usage = {
  used: number;
  running: number;
  resetAt: number | null;
};

export type Quota = { ip: Usage; site: Usage };

export function clientHash(request: Request) {
  // Vercel overwrites this header, so a visitor cannot choose the address.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();

  return createHmac("sha256", process.env.IP_HASH_SECRET!)
    .update(ip || "unknown")
    .digest("hex");
}

export function quotaMessage({ ip, site }: Quota) {
  if (ip.used >= IP_MAX) {
    return `You have used all ${IP_MAX} audits. Please wait until your next 24-hour period starts.`;
  }
  if (site.used >= SITE_MAX) {
    return "The site has reached its daily limit for all visitors. Please wait until the next 24-hour period starts.";
  }

  return "All free slots are held by running audits. Please try again in a few minutes.";
}
