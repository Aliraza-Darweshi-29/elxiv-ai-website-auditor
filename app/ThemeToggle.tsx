"use client";

const styles = {
  button: "cursor-pointer rounded border bg-surface px-3 py-1 text-sm",
};

function toggle() {
  const root = document.documentElement;
  const current =
    root.dataset.theme ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";

  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // The choice still applies to this visit.
  }
}

export default function ThemeToggle() {
  return (
    <button type="button" onClick={toggle} className={styles.button}>
      Light / Dark
    </button>
  );
}
