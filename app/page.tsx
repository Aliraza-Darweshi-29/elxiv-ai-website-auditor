import Link from "next/link";

import AuditForm from "./AuditForm";

const criteria = [
  ["Performance", "How fast the page loads on mobile."],
  ["Accessibility", "Whether more people can use the page."],
  ["SEO", "How well search engines can read it."],
  ["Security", "HTTPS and protective headers."],
  ["Links", "Broken links on the page."],
  ["Structure", "Valid HTML, semantic tags and images."],
];

const sampleId = process.env.SAMPLE_REPORT_ID;

const styles = {
  main: "mx-auto w-full max-w-2xl space-y-10 px-4 py-12",
  hero: "space-y-3 text-center",
  title: "text-3xl font-semibold sm:text-4xl",
  accent: "text-accent",
  lead: "text-muted",
  heading: "text-lg font-semibold",
  section: "space-y-4",
  grid: "grid gap-3 sm:grid-cols-2",
  card: "rounded border bg-surface p-4 hover:border-glow",
  name: "font-semibold",
  text: "text-sm text-muted",
  links: "flex flex-wrap justify-center gap-6",
  link: "underline",
};

export default function Home() {
  return (
    <main className={styles.main}>
      <header className={styles.hero}>
        <h1 className={styles.title}>
          <span className={styles.accent}>ELXIV</span> Website Auditor
        </h1>
        <p className={styles.lead}>
          Check any web page and get a clear report with practical fixes. Free,
          no signup.
        </p>
      </header>
      <AuditForm />
      <section className={styles.section}>
        <h2 className={styles.heading}>What we check</h2>
        <ul className={styles.grid}>
          {criteria.map(([name, text]) => (
            <li key={name} className={styles.card}>
              <h3 className={styles.name}>{name}</h3>
              <p className={styles.text}>{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <nav className={styles.links}>
        {sampleId && (
          <Link href={`/audits/${sampleId}`} className={styles.link}>
            View a sample report
          </Link>
        )}
        <Link href="/methodology" className={styles.link}>
          How we check
        </Link>
      </nav>
    </main>
  );
}
