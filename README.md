# Resume Shapeshifter

JD-to-resume tailoring engine — match scoring, gap analysis, and side-by-side PDF proof artifacts.

**Status:** Phase 5 (polish, demo, deploy) complete.

## Prerequisites

- Node.js **20+**
- npm
- **Playwright Chromium** for PDF export (`npx playwright install chromium`)

> If the repo lives in a OneDrive-synced folder, `node_modules` can be slow or lock files. Prefer a local non-synced clone for development.
>
> Dev uses **webpack** (`next dev --webpack`) because Turbopack can panic on OneDrive paths (`Next.js package not found` on `/tailor`).

## Setup

```bash
cd resume-shapeshifter
npm install
npx playwright install chromium
cp .env.example .env.local   # set GROQ_API_KEY for analyze/tailor
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Next.js dev server (webpack) |
| `npm run build` | Production build |
| `npm test` | Vitest (schemas, PDF HTML, export guards) |
| `npm run lint` | ESLint |

## Workflow

1. Set `GROQ_API_KEY` in `.env.local` ([Groq Console](https://console.groq.com/keys)).
2. Open `/tailor` and paste resume + JD (or **Load sample**).
3. **Analyze match** — Groq parses inputs, scores, and gaps.
4. **Generate tailored resume** — review at `/tailor/review`.
5. Review risk flags and confirm bullets on the review page.
6. Acknowledge the disclaimer and **Download tailored + comparison PDFs** (Playwright; no LLM on export).

## Phase 4 guardrails

- Post-LLM checks: new entities, metrics, seniority drift → `riskFlag` on bullets
- Review UI: confidence badges, risk banner, per-bullet confirmations
- Export: disclaimer + confirm modal; optional **strict mode** (`STRICT_EXPORT=true` + `NEXT_PUBLIC_STRICT_EXPORT=true`)
- Optional file upload: `ENABLE_FILE_UPLOAD=true` + `NEXT_PUBLIC_ENABLE_FILE_UPLOAD=true` (PDF/DOCX via `/api/parse-document`)

## PDF export (Phase 3)

- Renderer: **Playwright** + HTML templates in `src/templates/`
- Service: `src/services/pdf-generator.ts`
- API: `POST /api/export` with `{ "runId": "..." }` → base64 PDFs in JSON
- Comparison PDF: scores, JD summary, side-by-side bullets (changed rows highlighted), gaps, disclaimer

## Key modules

- Zod schemas: `src/lib/schemas.ts`
- Groq: `src/lib/llm/*`, `src/prompts/*`
- Orchestrator: `src/lib/orchestrator.ts`, export: `src/lib/export.ts`
- PDF: `src/lib/pdf/*`, `src/services/pdf-generator.ts`
- APIs: `/api/analyze`, `/api/tailor`, `/api/export`, `/api/runs/:id`

## Documentation

- [programStatement.md](../programStatement.md)
- [docs/architecture.md](../docs/architecture.md)
- [docs/implementation-plan.md](../docs/implementation-plan.md)
- [docs/deployment-plan.md](../docs/deployment-plan.md)
- [docs/demo-script.md](../docs/demo-script.md)
- [docs/edge-cases/](../docs/edge-cases/)

## Deploy on Vercel

1. Import repo with **Root Directory** = `resume-shapeshifter` (if monorepo).
2. Set `GROQ_API_KEY` in Vercel environment variables.
3. Deploy (Pro recommended for 60s API timeouts).

See [docs/deployment-plan.md](../docs/deployment-plan.md) for the full checklist. PDF export uses `@sparticuz/chromium` on Vercel; tailor/export send the client `run` snapshot when the serverless store misses a run.

## Environment variables

See [.env.example](./.env.example). **Do not commit** `.env` or `.env.local`.
