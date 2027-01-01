# ELXIV Website Auditor

A web app by **ELXIV Systems** that audits public web pages and turns the results into clear, evidence-based reports.

**[Live Demo](https://elxiv-ai-website-auditor.vercel.app)** · **[Source Code](https://github.com/ELXIV-Systems/elxiv-ai-website-auditor)**

## Screenshots

### Home

![Home page](docs/screenshots/home.png)

### Audit Report

![Audit report](docs/screenshots/report.png)

## Features

- Audit public pages by URL.
- Six audit categories: Performance, Accessibility, SEO, Security, Links and Structure.
- Overall score and individual category scores.
- Issue detection with severity, evidence, explanations and suggested fixes.
- Interactive issue filtering and expandable details.
- Markdown and JSON report downloads.
- Print or save as PDF from the browser.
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

## Limitations

- Some sites serve automated tools a simpler version than visitors see, so results may differ.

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

## Getting Started

You need Node.js, npm and a PostgreSQL database.

```bash
git clone https://github.com/ELXIV-Systems/elxiv-ai-website-auditor.git
cd elxiv-ai-website-auditor
```

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Run `npx drizzle-kit migrate` to create the database tables.
4. Run `npm run dev` and open http://localhost:3000.

### Environment Variables

| Name                 | Purpose                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`       | PostgreSQL connection string (required)                                 |
| `IP_HASH_SECRET`     | Random secret for hashing IP addresses (required)                       |
| `CRON_SECRET`        | Protects the daily cleanup route                                        |
| `PAGESPEED_API_KEY`  | Performance and Accessibility scores                                    |
| `GEMINI_API_KEY`     | AI explanations ([get a key](https://aistudio.google.com/apikey))       |
| `GROQ_API_KEY`       | Fallback AI provider ([get a key](https://console.groq.com/keys))       |
| `OPENROUTER_API_KEY` | Fallback AI provider ([get a key](https://openrouter.ai/settings/keys)) |
| `SAMPLE_REPORT_ID`   | Report linked from the home page                                        |

### Sample Report

Run an audit, set `expires_at` to `NULL` for that row in the `audits` table, then set `SAMPLE_REPORT_ID` to its ID and redeploy.

### Checks

```bash
npm run lint
npm test
npm run build
```

## Documentation

See [docs/SPEC.md](docs/SPEC.md) for the full specification.
