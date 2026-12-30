# ADR 0001: Run production migrations in the Vercel build

- Status: Accepted
- Date: 2026-12-30

## Context

Production migrations must run before new code serves traffic. The obvious
alternative — a separate workflow running `prisma migrate deploy` on push to
`main` — races the automatic Vercel deploy: the new build can serve traffic
before the migration finishes, or (for a destructive migration) after it.
Additive migrations would have a short unsafe window; destructive ones would
be unsafe at any timing.

This project follows the starter-kit pattern that exists to prevent that race.

## Decision

Run `prisma migrate deploy` inside `vercel-build`
(`node scripts/migrate-if-prod.mjs && next build`), production only
(`VERCEL_ENV === "production"`). Preview and development builds skip it.
`npm run build` stays `next build`, so local runs and `/feature complete`
gates never touch the database. The GitHub workflow remains as a
manual/emergency trigger (`workflow_dispatch`).

## Consequences

- A migration failure fails the build, so no bad deploy goes out.
- Previews do not mutate the shared database.
- Destructive migrations still need expand/contract across two releases (see `context/coding-standards.md`).
- `DIRECT_URL` is required in the Vercel Production environment (fallback: `DATABASE_URL` via `prisma7.config.ts` precedence).
- PRs with schema changes preview against the old schema (expected: previews skip migrations).

## Alternatives

- `migrate.yml` + Vercel Deploy Hook: rejected — more moving parts, and auto-deploy would have to be disabled to avoid the original race.