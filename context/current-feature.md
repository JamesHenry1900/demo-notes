# Save a note and see it listed

## Status

Not Started

## Goals

- Save a note (title + body) and see it at the top of the list immediately
- List all notes newest first, persisted in Postgres across refreshes
- One screen at `/` with the form and the newest-first list

## Notes

spec: context/features/save-and-list-notes.md

## History

<!-- Keep this updated. Newest first -->

- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
