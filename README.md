# Neev — AI Growth Operator

> **Neev** (नींव) means *foundation*. Not another chatbot — a business operating tool.

A business owner enters their website and business profile. Neev automatically produces a
complete growth operating system: business analysis, competitor research, SEO audit,
90 ready-to-publish content pieces, a lead generation playbook with ready-to-send
sequences, a website conversion audit, a 30/60/90-day roadmap — plus an AI consultant
that has read all of it.

## Quick start (local dev)

Requirements: **Node 20+**. That's it — no Docker, no local Postgres.

```bash
npm install
cp .env.example .env        # defaults work out of the box
npm run db:migrate          # boots an embedded Postgres + applies migrations
npm run dev                 # starts embedded Postgres + Next.js on :3000
```

Open http://localhost:3000, create an account, and run your first analysis.

By default `NEEV_AI_MOCK=1` is set, so the **entire product works with zero API keys**
(a deterministic demo engine generates business-aware reports). To use live AI, add any
provider key to `.env` (or in Settings → AI engine inside the app) and optionally set
`NEEV_AI_MOCK=0`.

## Features

| # | Feature | Where |
|---|---------|-------|
| 1 | Business Analyzer — model, positioning, USP, weaknesses | `/dashboard/:id/analysis` |
| 2 | Competitor Research — strengths, weaknesses, market gaps | `/dashboard/:id/competitors` |
| 3 | SEO Audit — scored, with issues, keywords, quick wins | `/dashboard/:id/seo` |
| 4 | Content Strategist — 30 LinkedIn + 30 X + 30 IG + blogs/videos/reels | `/dashboard/:id/content` |
| 5 | Lead Generation — ICP, personas, email & LinkedIn sequences | `/dashboard/:id/leads` |
| 6 | Conversion Audit — scored, with headline rewrites & CTA copy | `/dashboard/:id/seo` (tab) |
| 7 | Growth Roadmap — 30/60/90-day trackable tasks | `/dashboard/:id/roadmap` |
| 8 | AI Growth Consultant — chat grounded in every report | `/dashboard/:id/consultant` |
| 9 | Dashboard — overview with scores, stats, and next actions | `/dashboard/:id` |

## Architecture

```
src/
  app/                  Next.js 15 App Router (pages + API route handlers)
  components/           UI (brand primitives + feature components)
  lib/                  env validation, db client, auth, crypto, utils
  server/
    ai/                 ★ AI Gateway — multi-provider routing + fallback
    analysis/           ★ Analysis engine — scraper, steps, pipeline, runner
    queries.ts          ownership-enforced data access
    rate-limit.ts       sliding-window rate limiting
    audit.ts            audit trail
prisma/                 PostgreSQL schema + migrations
scripts/                embedded Postgres dev tooling
docs/                   architecture notes + ADRs
```

**Stack:** Next.js 15 · TypeScript · Tailwind CSS v4 · Prisma + PostgreSQL ·
Better Auth · TanStack Query · Framer Motion · Zod.

### The AI Gateway (`src/server/ai`)

The platform never depends on one model vendor. Callers request a *task kind*
(`research`, `analysis`, `content`, `reasoning`, `chat`); the gateway routes to the best
configured provider and falls back automatically on failure. Users never see (or need to
know) which model ran.

Supported providers: **OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, Mistral,
Ollama, any OpenAI-compatible endpoint** — via env vars or encrypted keys added in
Settings (AES-256-GCM at rest). Routing overrides: `AI_ROUTE_CONTENT="anthropic:claude-sonnet-4-6"` etc.

### The analysis pipeline (`src/server/analysis`)

`scrape → business → competitors → seo → content → leads → conversion → roadmap`

Each step validates AI output against a Zod schema (with an automatic repair pass),
persists its report independently, and a failing step degrades the run instead of
killing it. Runs execute on an in-process background queue with live progress in the UI;
the queue is a swappable seam for BullMQ + Redis (see ADR-003).

## Security

- Sessions: Better Auth, secure cookies in production
- Provider API keys encrypted at rest (AES-256-GCM, `NEEV_ENCRYPTION_KEY`)
- All inputs validated with Zod; all queries ownership-scoped
- Rate limiting on analysis, chat, and creation endpoints
- Audit log for sensitive actions; security headers in `next.config.ts`

## Production deployment

1. Provision any PostgreSQL (Neon, RDS, Supabase…) and set `DATABASE_URL`
2. Set `BETTER_AUTH_SECRET`, `NEEV_ENCRYPTION_KEY` (32-byte hex), `BETTER_AUTH_URL`
3. Add at least one AI provider key; set `NEEV_AI_MOCK=0`
4. `npx prisma migrate deploy && npm run build && npm start`

Deploy on a long-running Node host (Railway, Render, Fly, a VM). The default in-process
job runner assumes a single node — for serverless or horizontal scale, add the BullMQ
driver (ADR-003).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | embedded Postgres + Next.js dev server |
| `npm run db:migrate` | run Prisma migrations against the dev DB |
| `npm run db:studio` | Prisma Studio (run `npm run db:start` first) |
| `npm run build` / `start` | production build / serve |
| `npm run typecheck` | TypeScript check |

See [docs/architecture.md](docs/architecture.md) and [docs/adr](docs/adr) for design decisions.
