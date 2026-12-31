# Current Feature

<!-- Feature Name -->

## Status

<!-- Not Started|In Progress|Completed -->

Not Started

## Goals

<!-- Goals & requirements -->

## Notes

<!-- Any extra notes -->

## History

<!-- Keep this updated. Newest first -->

- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
