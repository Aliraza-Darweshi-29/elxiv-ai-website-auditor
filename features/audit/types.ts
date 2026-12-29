import type { PageSpeed } from "../checks/pagespeed";
import type { Finding } from "../checks/title";

export type Report = {
  status: "running" | "completed" | "failed" | "cancelled";
  step: string | null;
  url: string;
  pageTitle: string | null;
  error?: string;
  findings: Finding[];
  categoryScores: PageSpeed | null;
  expiresAt: string | null;
};
