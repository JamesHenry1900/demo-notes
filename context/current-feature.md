# Validate note input

## Status

Not Started

## Goals

- Reject notes with an empty or whitespace-only title or body, showing the user why
- Cap `title` at 100 characters and `body` at 2,000 characters in the form and server-side
- Store the trimmed title and body

## Notes

spec: context/features/validate-note-input.md

## History

<!-- Keep this updated. Newest first -->

- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
