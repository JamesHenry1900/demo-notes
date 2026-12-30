# Tooling: Prisma + Vitest setup — Spec

**Roadmap:** 1. **Tooling: Prisma + Vitest setup** — every later milestone's test step needs `npm run test`, and the first model needs Prisma + an initial migration — spec: context/features/tooling-setup.md
**Branch:** feature/tooling-setup

## Goal

A contributor can run `npm run test` and `npx prisma migrate status` on a fresh clone, and the `Note` model exists in Postgres through an initial migration — with no user-facing UI yet.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [ ] Prisma 7 is installed and configured (`prisma/schema.prisma`, `prisma7.config.ts`), reading `DATABASE_URL` for runtime and `DIRECT_URL ?? DATABASE_URL` for CLI migrations per ADR 0001
- [ ] `prisma/schema.prisma` defines `Note` with `id`, `title`, `body`, `createdAt` (server-generated, UTC) and no owner/`deletedAt`
- [ ] An initial migration exists under `prisma/migrations/` (created with `prisma migrate dev`), applied to the local dev DB
- [ ] `npx prisma migrate status` reports the database is in sync
- [ ] `npx prisma generate` produces the client and `src/lib/prisma.ts` exposes a single shared `PrismaClient` instance (singleton across dev hot reloads)
- [ ] Vitest is installed and configured for unit tests only (Node environment, `@/*` path alias resolved), with `npm run test` (single run) and `npm run test:watch` (watch mode) in `package.json`
- [ ] `npm run test` passes on a trivial test (e.g. a `src/lib` utility) so the script is proven end to end
- [ ] `npm run build` remains `next build` and does not touch the database; production migrations still run only via `scripts/migrate-if-prod.mjs` in the Vercel build
- [ ] `npm run lint`, `npm run build` and `npx tsc --noEmit` pass

## Edge cases

- `DIRECT_URL` unset locally — Prisma CLI falls back to `DATABASE_URL` (no `-pooler` host requirement for local dev)
- Fresh clone with no `.env` — `.env.example` documents both variables; the build must still pass without a database
- `prisma generate` output must be gitignored and regenerated on install (no generated client committed)
- Dev hot reload creating multiple `PrismaClient` instances — avoided by the `src/lib/prisma.ts` singleton
- Tests must not require a live database in this slice

## Out of scope

- Any UI, page or Server Action — the `/` screen and save flow are milestone 2
- Input validation, delete, undo (milestones 3–5)
- CI workflows (milestone 6), Playwright/e2e (milestone 7)
- Seed data

## Notes

- Stack per `context/project-overview.md` §7 and `context/coding-standards.md`: Next.js 16 App Router + TypeScript, Prisma 7 (migrations only — `prisma migrate dev`, never `db push`), Tailwind v4.
- `Note.id` — cuid/uuid generated on create; `title`/`body` are required text; `createdAt` defaults to now (UTC). Column types must accept whatever the form will send in milestone 2 (no length validation yet).
- ADR 0001: production migrations run in `vercel-build` (`VERCEL_ENV=production` only); previews skip; `.github/workflows/migrate.yml` stays manual/emergency.
- `context/ai-interaction.md`: Vitest is unit tests only (server actions and utilities) — no component tests.
- Keep `package.json` scripts exactly `test` and `test:watch` so later milestones and CI can call `npm run test` uniformly.
