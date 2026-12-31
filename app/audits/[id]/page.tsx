import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import ReportView from "./ReportView";

export const metadata: Metadata = {
  title: "Audit report | ELXIV Website Auditor",
  robots: { index: false },
};

const styles = {
  main: "mx-auto w-full max-w-xl space-y-6 px-4 py-12",
  title: "text-2xl font-semibold",
  back: "underline print:hidden",
  note: "text-sm text-muted",
  noteLink: "underline",
};

export default function AuditPage({ params }: PageProps<"/audits/[id]">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>ELXIV Website Auditor</h1>
      <Suspense fallback={<p>Loading...</p>}>
        {params.then(({ id }) => (
          <ReportView key={id} id={id} />
        ))}
      </Suspense>
      <p className={styles.note}>
        Automated checks cannot find every problem.{" "}
        <Link href="/methodology" className={styles.noteLink}>
          Read the limits of automated checks
        </Link>
      </p>
      <Link href="/" className={styles.back}>
        Audit another page
      </Link>
    </main>
  );
}
