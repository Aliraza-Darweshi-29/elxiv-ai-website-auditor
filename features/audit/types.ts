import type { CategoryScores } from "./score";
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
  expiresAt: string | null;
};
