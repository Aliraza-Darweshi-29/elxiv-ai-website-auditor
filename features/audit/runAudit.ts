import { insertFindings, updateRunning } from "../../db/audits";
import { checkTitle } from "../checks/title";
import { fetchMessages, fetchPage } from "../fetch/fetchPage";

export async function runAudit(id: string, url: string) {
  try {
    const page = await fetchPage(url);

    if (page.status >= 400) {
      await updateRunning(id, {
        status: "failed",
        error: `HTTP_${page.status}`,
      });
      return;
    }

    await updateRunning(id, { step: "checking" });
    const { pageTitle, findings } = checkTitle(page.html);

    await updateRunning(id, { step: "saving" });
    // Findings are saved first so a completed report is never missing them.
    await insertFindings(id, findings);
    await updateRunning(id, { status: "completed", pageTitle });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";

    if (!(code in fetchMessages)) console.error(error);
    await updateRunning(id, {
      status: "failed",
      error: code in fetchMessages ? code : "INTERNAL",
    });
  }
}
