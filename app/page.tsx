import AuditForm from "./AuditForm";

const styles = {
  main: "mx-auto w-full max-w-xl space-y-6 px-4 py-12",
  title: "text-2xl font-semibold",
};

export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>ELXIV Website Auditor</h1>
      <AuditForm />
    </main>
  );
}
