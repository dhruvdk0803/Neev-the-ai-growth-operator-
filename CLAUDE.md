# Neev — AI Growth Operator

Production-grade SaaS: user enters their website/business profile → background pipeline
generates a complete growth strategy (analysis, competitors, SEO, content, leads,
conversion, roadmap) → dashboard + AI consultant grounded in the reports.

## Commands
- `npm run dev` — boots embedded Postgres (port 5433, `.pgdata/`) + Next.js on :3000
- `npm run db:migrate -- --name <name>` — Prisma migration against the dev DB
- `npm run typecheck` — tsc; run before committing
- `npm run build` — production build

## Architecture rules
- **AI calls go through `src/server/ai/gateway.ts` only** — callers pass a task kind
  (`research|analysis|content|reasoning|chat`), never a provider/model. Users must never
  see provider names. New report types: add a Zod schema in
  `src/server/analysis/schemas.ts`, a step in `steps.ts`, a mock generator in
  `mock-data.ts`, and wire it in `pipeline.ts`.
- **Data access from pages goes through `src/server/queries.ts`** — every query is
  scoped by the authenticated `userId`; never trust a raw business/report id.
- Background jobs: `enqueueAnalysis(runId)` from `src/server/analysis/runner.ts`
  (in-process queue; see docs/adr/003 before changing).
- Reports are immutable rows; dashboards read the latest per type. User-trackable state
  lives in `ContentItem` / `RoadmapTask`, not in report JSON.

## Brand (do not drift)
Charcoal `#181818` sidebar, sand `#F7F3ED` background, terracotta `#C86B3C` primary,
white cards with 18px radius and subtle shadows. Tokens live in `src/app/globals.css`
(`@theme`). Buttons 14px radius. Lucide icons, stroke 1.75. No purple gradients, no
sparkles/robot iconography, animations 200–300ms fade/scale/slide only.

## Gotchas
- Dev DB is embedded Postgres; it must be initialized UTF-8 (`scripts/db.mjs` handles
  this). If `.pgdata` gets corrupted, delete it and re-run `npm run db:migrate`.
- `NEEV_AI_MOCK=1` (default in dev) makes the whole product work without API keys.
- Demo login from verification: demo@neev.app / demo-password-123 (local DB only).
