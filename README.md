# ELXIV Website Auditor

A free web app by **ELXIV Systems** that audits a single web page and turns the results into a clear report you can show to a non-technical client.

> **Status:** In development. The features below are planned and not all of them are available yet.

## Planned Features

- Audit any public page by URL, with live progress and cancel
- Six categories: Performance, Accessibility, SEO, Security, Links and Structure
- Overall score and a score for each category
- Severity, evidence, plain-language explanation and fix for every issue
- Filter, search and copy findings
- Private report link, Markdown and JSON download, Print / Save as PDF
- A sample report
- No signup and no visitor API key

## How Scoring Works

- **Performance** (mobile) and **Accessibility** come from the Google PageSpeed Insights API.
- **SEO, Security, Links and Structure** are checked by the app's own code. Each starts at 100, with deductions per issue: Critical 30, High 18, Medium 10, Low 5 (minimum 0).
- The overall score is the average of completed categories. A category that could not be completed shows N/A.
- AI only explains and prioritizes findings. It never changes a score, and the report still works if AI is unavailable.

## Limits

- 3 audits per IP and 45 audits site-wide per day. A full quota resets after 24 hours.
- Failed or cancelled audits do not use your quota.
- Up to 10 attempts per IP per hour.
- Up to 50 unique links are checked per page.
- Reports are kept for 30 days.

## Security

Planned protections:

- Only public `http` and `https` URLs are accepted
- SSRF prevention, including validation of every redirect and link
- Time and size limits on fetched pages
- API keys stay on the server
- IP addresses are stored only as a hash

## Technology Stack

- Next.js 16 (App Router), React 19, TypeScript 5.9
- Tailwind CSS 4
- PostgreSQL (Neon), Drizzle ORM
- Zod 4, Cheerio
- Gemini API, PageSpeed Insights API
- Vitest, Prettier
- Vercel

## Documentation

See [docs/SPEC.md](docs/SPEC.md) for the full specification.

## Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and fill in your own keys. Then open [http://localhost:3000](http://localhost:3000).

## About ELXIV Systems

ELXIV Website Auditor is developed by **ELXIV Systems**, a software and technology company focused on building modern web applications, SaaS platforms, and practical software solutions.

**The Past Shaped Us. The Future Is Ours.**
