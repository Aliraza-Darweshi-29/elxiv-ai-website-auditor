import type { Metadata } from "next";
import Link from "next/link";

import { IP_MAX, MAX_ATTEMPTS, SITE_MAX } from "../../features/limits/rules";

export const metadata: Metadata = {
  title: "Methodology | ELXIV Website Auditor",
  description:
    "What ELXIV Website Auditor checks, how it scores a page, its daily limits and how long reports are kept.",
};

const sections = [
  {
    title: "What we check",
    items: [
      "Performance (mobile): LCP (good at 2.5 s or less), CLS (good at 0.1 or less) and TBT, measured by Google PageSpeed Insights.",
      "Accessibility (mobile): alternative text, form labels, text contrast and page language, from PageSpeed Insights.",
      "SEO: title, meta description, headings, canonical link and indexing rules.",
      "Security: HTTPS and security headers.",
      "Links: broken links, checking up to 50 unique addresses.",
      "Structure: HTML5 doctype, repeated ids, the main landmark, and image sizes and formats.",
    ],
  },
  {
    title: "How we score",
    items: [
      "Each category is scored from 0 to 100.",
      "Performance and Accessibility use the Lighthouse score from PageSpeed Insights.",
      "The other categories start at 100 and lose points for each issue: Critical 30, High 18, Medium 10, Low 5.",
      "The overall score is the average of the completed categories. A category that could not run shows N/A and is left out.",
      "Code calculates the scores. AI only writes explanations, and the report still works without it.",
    ],
  },
  {
    title: "Limits of automated checks",
    items: [
      "Only the one page you enter is checked, not the whole website.",
      "The page is read as the server sends it. Content added later by scripts can be missed by our own checks.",
      "Automated tests find only some accessibility and security problems. A high score is not proof that a page is fully accessible or secure.",
      "Performance results come from a lab test and can change between runs.",
      "Some sites block automated visitors, so a working link or page may be reported as failed.",
      "Some sites serve automated tools a simpler version than visitors see, so results may differ.",
      "AI explanations can be wrong. Check them against the evidence.",
    ],
  },
  {
    title: "Daily limits",
    items: [
      `Each visitor can complete ${IP_MAX} audits, and the whole site ${SITE_MAX}, in a 24-hour period.`,
      "A period starts with the first completed audit. When a limit is full, it opens again 24 hours later.",
      "Failed and cancelled audits are not counted. A running audit holds one place until it ends.",
      `You can try up to ${MAX_ATTEMPTS} times per hour, including rejected addresses.`,
      "The limits keep this tool free by preventing heavy traffic and server costs.",
    ],
  },
  {
    title: "Retention and privacy",
    items: [
      "Reports are kept for 30 days. After that only the report ID and expiry date remain.",
      "Anyone who has the private link can open the report.",
      "IP addresses are stored only as a keyed hash.",
      "The page address and the issues found may be sent to an AI service to write the explanations.",
    ],
  },
];

const styles = {
  main: "mx-auto w-full max-w-2xl space-y-8 px-4 py-12",
  title: "text-3xl font-semibold",
  section: "space-y-3",
  heading: "text-lg font-semibold",
  list: "list-disc space-y-2 pl-5 text-muted",
  back: "underline",
};

export default function MethodologyPage() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Methodology</h1>
      {sections.map(({ title, items }) => (
        <section key={title} className={styles.section}>
          <h2 className={styles.heading}>{title}</h2>
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <Link href="/" className={styles.back}>
        Audit a page
      </Link>
    </main>
  );
}
