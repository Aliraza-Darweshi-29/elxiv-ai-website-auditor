"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const styles = {
  link: "rounded border bg-surface px-3 py-1 text-sm",
};

export default function HomeLink() {
  if (usePathname() === "/") return null;

  return (
    <Link href="/" className={styles.link}>
      Home
    </Link>
  );
}
