# ELXIV Website Auditor — Specification

A free web app that audits one web page and produces a report a non-technical client can understand.

## Principles

- The site and reports are in English only: UI, errors, metadata, AI output and downloads.
- Code and PageSpeed score. AI only explains and prioritizes.
- A failing external service never breaks the whole report.
- Code is written from scratch and follows the ELXIV Systems coding standard.

## Scope

**In:** one page per audit, live progress with cancel, six categories, report with filter, search and copy, private link, Markdown and JSON download, Print / Save as PDF, a real saved sample report (never expires), no signup.

**Out:** accounts, payment, full-site crawl, direct PDF generation, history and comparison, scheduling and email, agency branding, manual deletion, other languages, backlink and keyword analysis.

## Categories

| Category      | Checks                                                     | Source             |
| ------------- | ---------------------------------------------------------- | ------------------ |
| Performance   | Mobile: LCP (good ≤ 2.5 s), CLS (good ≤ 0.1), TBT          | PageSpeed Insights |
| Accessibility | Alt text, form labels, contrast, page language             | PageSpeed Insights |
| SEO           | Title, meta description, headings, canonical, indexability | Own code           |
| Security      | HTTPS and security headers                                 | Own code           |
| Links         | Broken links, up to 50 unique                              | Own code           |
| Structure     | HTML validity, semantic tags, image dimensions and formats | Own code           |

## Scoring

- Each category is 0–100. Performance and Accessibility use the Lighthouse score.
- Own categories start at 100, with a floor of 0: Critical −30, High −18, Medium −10, Low −5.
- The overall score is the average of completed categories. An incomplete category is N/A.
- Framework scripts are not penalized.
- An unchanged page gets the same scores in the four own categories.

## Report

- Top: audited site name and link, expiry date and days left, overall and category scores, plain-language summary.
- Each finding: severity, evidence, explanation and fix. Technical details open on click.
- Links: broken count and list first, then the full list. State partial checks, for example "50 of 320".
- Header fixes are merged into one config, with a warning to test CSP first.
- Print expands all details.

## Limits and Retention

- 3 audits per IP and 45 site-wide per day.
- A full quota blocks for 24 hours. A quota that is not full resets 24 hours after the first audit.
- Failed or cancelled audits do not use quota. A running audit reserves one slot.
- 10 attempts per IP per hour, including rejected URLs.
- The UI shows remaining audits, time until reset and the reason for the limits.
- Reports are kept for 30 days. Then only `id` and `expires_at` remain, and the link shows "expired".

## Security

- Only `http` and `https`. URLs without a protocol are rejected.
- Reject localhost, private and reserved IP addresses.
- Connect to the validated IP (DNS rebinding protection).
- Validate every redirect, for page fetches and link checks.
- Enforce time and size limits.
- Keys stay on the server. IP addresses are stored only as a keyed hash.
- Page content is untrusted: it is data for the AI, and it is rendered as plain text.
- Report IDs are long and random.

## Pages and States

| Route          | States                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `/`            | Idle, submitting, invalid or internal URL, IP quota full, site quota full, attempt limit, server error |
| `/audits/[id]` | Running, completed, no issues, category N/A, no AI, failed, cancelled, not found, expired              |
| `/methodology` | Criteria, scoring, limits, retention                                                                   |

All pages work at 360 px, in light and dark mode.

## Flow

1. Receive and validate the URL.
2. Check attempt limit and quotas; reserve a slot.
3. Create the audit and its private link.
4. Fetch the page safely.
5. Run own checks and PageSpeed in parallel.
6. Score.
7. Ask AI for explanations (continue on failure).
8. Save and show the report.

The audit runs with `after()`. The client polls its status.A run still running after 120 seconds is marked failed when it is read.

## API

| Endpoint                       | Result                 | Errors        |
| ------------------------------ | ---------------------- | ------------- |
| `POST /api/audits`             | `id`                   | 400, 429, 500 |
| `GET /api/audits/[id]`         | Current step or report | 404, 410, 500 |
| `POST /api/audits/[id]/cancel` | Confirmation           | 404, 409, 500 |
| `GET /api/quota`               | Remaining and reset    | 500           |
| `GET /api/cron/cleanup`        | Daily expiry cleanup   | 401           |

## Data

- `audits`: id, url, page_title, status (running, completed, failed, cancelled), step, error, score, category_scores, links, summary, ip_hash, created_at, expires_at (null for the sample report). After expiry every other column is cleared.
- `findings`: id, audit_id, category, severity, title, evidence, fix, explanation
- `limits`: key (IP hash or site), used, window_started_at, blocked_until, attempts, attempts_window_started_at

## AI

Start with Gemini. Add two other free services later as fallback. If all fail, the report has no AI text. Do not use multiple accounts of one service to bypass its limits.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL (Neon), Drizzle, Zod, Cheerio, Vitest, Prettier, Vercel.

```
app/
features/
  fetch/
  checks/
  scoring/
  explain/
db/
```

## Design: Ivory & Champagne

Modern, minimal, luxury. Follows the system theme, with a manual toggle. Fonts: Geist and Geist Mono. Contrast meets WCAG AA.

| Token      | Light   | Dark    |
| ---------- | ------- | ------- |
| background | #F7F4EC | #0F0F11 |
| surface    | #FFFDF8 | #18181B |
| text       | #1F1E1C | #F1EEE7 |
| muted      | #66625B | #A5A19A |
| border     | #E3DED3 | #2B2B30 |
| accent     | #7A5C24 | #D9BC7A |
| on accent  | #FFFDF8 | #17140D |
| glow       | #C9A45C | #E8CC8A |
| critical   | #B23A30 | #FF8A7A |
| high       | #A04A12 | #F2A15F |
| medium     | #74477A | #C9A0CE |
| low        | #525C68 | #A3AFBD |

Severity always has a text label. Glow only on borders, hover, focus and the score ring, softer in light mode.

## Acceptance

- A valid URL produces a full report; an internal address is rejected.
- A report is ready in under 2 minutes.
- AI or PageSpeed failure does not break the report.
- The fourth successful audit from one IP in a day is rejected.
- Expired reports show the correct message.
- Layout works at 360 px in both themes, and print output is complete.
- No Persian text in the site or reports.
