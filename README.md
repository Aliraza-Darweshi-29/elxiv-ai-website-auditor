# ELXIV Website Auditor

A web app by **ELXIV Systems** that audits public web pages and turns the results into clear, evidence-based reports.

## Features

- Audit public pages by URL.
- Six audit categories: Performance, Accessibility, SEO, Security, Links and Structure.
- Overall score and individual category scores.
- Issue detection with severity, evidence, explanations and suggested fixes.
- Interactive issue filtering and expandable details.
- Markdown and JSON report downloads.
- PDF generation and Print.
- Personal and site-wide usage quotas.

## How Scoring Works

- **Performance** (mobile) and **Accessibility** come from the Google PageSpeed Insights API.
- **SEO, Security, Links and Structure** are checked by the app's own code. Each starts at 100, with deductions per issue: Critical 30, High 18, Medium 10, Low 5 (minimum 0).
- The overall score is the average of completed categories. A category that could not be completed shows N/A.
- AI explains and prioritizes findings. It never changes scores, and reports remain available if AI is unavailable.

## Limits

- 3 audits per IP and 45 audits site-wide per day.
- Quotas reset after 24 hours.
- Failed or cancelled audits do not use quota.
- Up to 10 attempts per IP per hour.
- Up to 50 unique links are checked per page.
- Reports are kept for 30 days.

## Security

- Only public `http` and `https` URLs are accepted.
- SSRF prevention and redirect validation.
- Time and size limits on fetched pages.
- API keys stay on the server.
- IP addresses are stored only as hashes.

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
