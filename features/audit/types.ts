import type { CategoryScores } from "./score";
import type { LinkResult } from "../checks/links";
import type { Finding } from "../checks/title";

export type Report = {
  status: "running" | "completed" | "failed" | "cancelled";
  step: string | null;
  url: string;
  pageTitle: string | null;
  error?: string;
  findings: Finding[];
  score: number | null;
  categoryScores: CategoryScores | null;
  summary: string | null;
  links: { total: number; checked: number; items: LinkResult[] } | null;
  expiresAt: string | null;
};
