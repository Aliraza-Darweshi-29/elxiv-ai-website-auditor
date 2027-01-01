import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";

import "./globals.css";
import HomeLink from "./HomeLink";
import ThemeToggle from "./ThemeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ELXIV Website Auditor | Clear Website Audit Reports",
  description:
    "Free website audit for any page: performance, accessibility, SEO, security, links and structure, explained in plain English with practical fixes.",
};

const styles = {
  html: "h-full antialiased",
  body: "flex min-h-full flex-col font-sans",
  bar: "flex justify-end gap-2 px-4 pt-4 print:hidden",
};

// Runs before the first paint, so a saved theme does not flash.
const themeScript = `try{const t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${styles.html}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={styles.body}>
        <div className={styles.bar}>
          {/* The path is only known at request time on report pages. */}
          <Suspense>
            <HomeLink />
          </Suspense>
          <ThemeToggle />
        </div>
        {children}
      </body>
    </html>
  );
}
