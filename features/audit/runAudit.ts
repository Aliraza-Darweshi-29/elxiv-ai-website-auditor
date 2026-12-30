import { insertFindings, updateRunning } from "../../db/audits";
import { completeAudit } from "../../db/limits";
import { checkLinks } from "../checks/links";
import { checkPageSpeed } from "../checks/pagespeed";
import { checkSecurity } from "../checks/security";
import { checkSeo } from "../checks/seo";
import { checkStructure } from "../checks/structure";
import { checkTitle } from "../checks/title";
import { fetchMessages, fetchPage } from "../fetch/fetchPage";
import { scoreAudit } from "./score";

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
    const title = checkTitle(page.html);
    const [links, speed] = await Promise.all([
      checkLinks(page.html, page.url),
      checkPageSpeed(page.url),
    ]);
    const findings = [
      ...title.findings,
      ...checkSeo(page.html, page.headers),
      ...checkSecurity(page.url, page.headers),
      ...checkStructure(page.html),
      ...links.findings,
      ...speed.findings,
    ];
    await updateRunning(id, { step: "saving" });
    // Findings are saved first so a completed report is never missing them.
    await insertFindings(id, findings);
    await completeAudit(id, {
      pageTitle: title.pageTitle,
      links: links.links,
      ...scoreAudit(findings, speed.result),
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";

    if (!(code in fetchMessages)) console.error(error);
    await updateRunning(id, {
      status: "failed",
      error: code in fetchMessages ? code : "INTERNAL",
    });
  }
}
