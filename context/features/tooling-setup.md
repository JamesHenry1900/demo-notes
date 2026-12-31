# Tooling: Prisma + Vitest setup — Spec

**Roadmap:** 1. **Tooling: Prisma + Vitest setup** — every later milestone's test step needs `npm run test`, and the first model needs Prisma + an initial migration — spec: context/features/tooling-setup.md
**Branch:** feature/tooling-setup

## Goal

A contributor can run `npm run test` and `npx prisma migrate status` on a fresh clone, and the `Note` model exists in Postgres through an initial migration — with no user-facing UI yet.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [x] Kit-copied files are present, matching the kit (verify against this checklist — do not write them from scratch): `prisma7.config.ts`, `vitest.config.mts`, `src/lib/prisma.ts`
- [x] `prisma.test.example.ts` copied to `src/lib/prisma.test.ts` and adapted: replace `bookmark` with `note` (`prisma.note.findMany` / `create` / `delete`)
- [x] Dependencies installed: `@prisma/client`, `@prisma/adapter-neon`, `@neondatabase/serverless`, `server-only` in `dependencies`; `prisma`, `vitest`, `dotenv` in `devDependencies`
- [x] `package.json` scripts merged (`build` stays `next build`): `vercel-build` (`node scripts/migrate-if-prod.mjs && next build`), `test` (`vitest run`), `test:watch` (`vitest`), `db:migrate`, `db:status`, `db:generate`, `postinstall` (`prisma generate`)
- [x] `.gitignore` adds `/src/generated/prisma` (the generated client is not committed)
- [x] `eslint.config.mjs` ignores `src/generated/**` (the generated client)
- [x] `prisma/schema.prisma`: generator `prisma-client` with output `../src/generated/prisma`, datasource `postgresql`, `Note { id, title, body, createdAt }` with `@@index([createdAt])`
- [x] Initial migration `prisma/migrations/<timestamp>_init/` committed (created with `prisma migrate dev --name init`), applied to the local dev DB, and `npx prisma migrate status` reports in sync
- [x] `npm run test` passes (the `src/lib/prisma.test.ts` smoke test proves the Prisma client exposes the `note` model without connecting to the database)
- [x] `npm run lint`, `npm run build` and `npx tsc --noEmit` pass; `npm run build` stays `next build` and never touches the database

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

- Kit-copied files: `prisma7.config.ts`, `vitest.config.mts`, `src/lib/prisma.ts` come from the kit's `milestone-tooling/` folder and are already present — verify them, don't invent them. `prisma.test.example.ts` is copied to `src/lib/prisma.test.ts` and adapted (`bookmark` → `note`).
- Stack per `context/project-overview.md` §7 and `context/coding-standards.md`: Next.js 16 App Router + TypeScript, Prisma 7 (migrations only — `prisma migrate dev`, never `db push`), Tailwind v4.
- `Note.id` — cuid/uuid generated on create; `title`/`body` are required text; `createdAt` defaults to now (UTC). Column types must accept whatever the form will send in milestone 2 (no length validation yet).
- `Note` has **no owner and no `deletedAt`** — shared global list, hard delete (rule stays).
- The generated client lives in `src/generated/prisma` — gitignored, eslint-ignored, not committed.
- ADR 0001: production migrations run in `vercel-build` (`VERCEL_ENV=production` only); previews skip; `.github/workflows/migrate.yml` stays manual/emergency.
- `context/ai-interaction.md`: Vitest is unit tests only (server actions and utilities) — no component tests.
- Keep `package.json` scripts exactly as listed in the checklist so later milestones and CI can call `npm run test` uniformly.
