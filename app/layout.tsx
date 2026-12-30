import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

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
  body: "flex min-h-full flex-col",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${styles.html}`}
    >
      <body className={styles.body}>{children}</body>
    </html>
  );
}
