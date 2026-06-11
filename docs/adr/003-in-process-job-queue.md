# ADR-003: In-process job queue with a swappable driver seam

**Status:** accepted · 2026-06-11

## Context
Analysis runs take minutes and must not block requests. The spec calls for a queue
system (BullMQ/Redis), but v1 deploys on a single long-running Node host and Redis is
not available in the dev environment.

## Decision
`src/server/analysis/runner.ts` exposes one contract — `enqueueAnalysis(runId)` — backed
by an in-process FIFO queue (concurrency 1). All progress state is persisted to
`AnalysisRun` (status + per-step states), so the UI polls the database, not the queue.
A stale-run reaper marks runs orphaned by server restarts as failed.

## Consequences
- Zero infrastructure for v1; jobs survive nothing fancier than they need to.
- Because callers depend only on `enqueueAnalysis` and state lives in Postgres,
  swapping in BullMQ + Redis + a separate worker process changes one module and zero
  callers. That swap is required before horizontal scaling or serverless deployment.
- Rate limiting and the queue share the same single-node assumption; both move to
  Redis together.
