# ADR-002: Embedded Postgres for local development

**Status:** accepted · 2026-06-11

## Context
Production targets PostgreSQL (Prisma, JSON columns, enums, arrays). The dev machine has
no Docker and no local Postgres, and "install Postgres first" is a bad onboarding story.
SQLite was rejected: no native JSON columns or string arrays in Prisma, and a different
dialect than production.

## Decision
Use the `embedded-postgres` npm package in dev: real PostgreSQL 17 binaries managed by
`scripts/db.mjs`, data in `.pgdata/` (gitignored), port 5433. `npm run dev` boots the
cluster before Next.js; `npm run db:migrate` wraps `prisma migrate dev`.

The cluster is initialized with `--encoding=UTF8 --locale=C` — Windows initdb otherwise
defaults to the ANSI codepage (WIN1252), which rejects non-Latin-1 characters in
generated content (found the hard way: "→" broke report inserts).

## Consequences
- `npm install && npm run dev` is the entire setup; dev and prod share one dialect and
  one schema/migration history.
- ~50 MB of binaries in node_modules (dev dependency only).
- Production is untouched: any `DATABASE_URL` works, `prisma migrate deploy` as usual.
