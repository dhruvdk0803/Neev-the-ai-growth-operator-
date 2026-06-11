# ADR-001: Multi-provider AI gateway with task-kind routing

**Status:** accepted · 2026-06-11

## Context
The product sells the platform, not the intelligence. It must not depend on a single
model vendor, must let the operator swap/mix providers freely, and end users must never
see which model served a request.

## Decision
A gateway layer (`src/server/ai`) where callers request a **task kind**
(`research | analysis | content | reasoning | chat`) instead of a model. The gateway:
- builds a candidate pool from env keys and DB-stored (encrypted) credentials,
- orders candidates by a per-task preference table, with `AI_ROUTE_*` env overrides,
- iterates candidates on failure (transport errors and invalid-JSON output both count),
- validates structured output against Zod schemas with one repair retry per provider.

Transports are plain `fetch` adapters: one OpenAI-compatible adapter covers OpenAI,
OpenRouter, Groq, Mistral, Ollama, and custom endpoints; Anthropic and Gemini get
native adapters. No vendor SDK dependencies.

## Consequences
- Adding a provider = one adapter (or none, if OpenAI-compatible) + a defaults entry.
- A `mock` provider slots into the same seam, making the full product demoable with
  zero keys and making pipeline tests deterministic.
- Per-vendor advanced features (tool use, JSON schema mode) are intentionally not used;
  prompt + validate + repair is vendor-neutral and good enough for report generation.
