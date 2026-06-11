# Neev architecture

## System overview

```
Browser ──► Next.js (App Router)
              │
              ├── Server Components ──► queries.ts ──► Prisma ──► PostgreSQL
              │
              ├── Route Handlers (/api/*)
              │     ├── auth        (Better Auth)
              │     ├── businesses  (create → enqueue analysis)
              │     ├── status      (run progress polling)
              │     ├── chat        (streaming consultant)
              │     └── settings    (encrypted provider credentials)
              │
              └── Background runner (in-process queue)
                    └── Analysis pipeline
                          ├── scraper (fetch + cheerio)
                          └── 7 AI steps ──► AI Gateway ──► provider APIs
```

## Key modules

### `src/server/ai` — AI Gateway
- `types.ts` — `TaskKind`, `ProviderHandle`, gateway errors
- `providers.ts` — three transport adapters: OpenAI-compatible (covers OpenAI,
  OpenRouter, Groq, Mistral, Ollama, custom endpoints), Anthropic native, Gemini native.
  All plain `fetch`, no vendor SDKs.
- `gateway.ts` — candidate resolution (env keys + DB-stored encrypted keys),
  task-preference ordering, env route overrides, fallback iteration,
  `generateObject` (Zod-validated JSON with one repair retry per provider),
  `streamText` (SSE streaming), and the mock provider seam for demo mode.

### `src/server/analysis` — Analysis engine
- `scraper.ts` — homepage + up to 5 key internal pages; titles, metas, headings,
  CTAs, text, alt-text stats. Failure-tolerant: pipeline continues from the profile alone.
- `schemas.ts` — Zod schemas per report type; the single source of truth for both
  AI validation and dashboard rendering.
- `steps.ts` — one function per report; content generation fans out per channel
  so token limits never truncate a batch.
- `mock-data.ts` — deterministic, business-aware demo generators (`NEEV_AI_MOCK=1`).
- `pipeline.ts` — sequential execution with per-step persisted state
  (`AnalysisRun.stepStates`); partial failure degrades, never destroys, a run.
- `runner.ts` — in-process FIFO queue (swappable; see ADR-003) + stale-run reaper.

### Data model highlights
- `Report` rows are immutable per run; the dashboard always reads the latest per type,
  which gives report history for free.
- `ContentItem` and `RoadmapTask` are materialized from their reports so users can
  track status (draft/scheduled/published, todo/done) without mutating reports.
- `ProviderCredential.encryptedApiKey` is AES-256-GCM (`src/lib/crypto.ts`).

## Future-platform notes (desktop / mobile)
All business logic lives behind HTTP route handlers + server modules; the React UI is a
client of those APIs. An Electron/Tauri shell or React Native/Expo app can consume the
same `/api/*` surface (Better Auth has native client support). No UI component imports
server code directly except via server components.

## Scaling path
1. Move the job runner to BullMQ + Redis (`REDIS_URL`), worker in a separate process
2. Swap in Redis-backed rate limiting (same `rateLimit` contract)
3. Add Sentry (`@sentry/nextjs`) and PostHog — integration points are env-gated
4. Vector search (pgvector) for consultant retrieval once report volume grows
