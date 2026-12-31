# Delete a note

<!-- Feature Name -->

## Status

<!-- Not Started|In Progress|Completed -->

Not Started

## Goals

<!-- Goals & requirements -->

- A visitor can delete any note from the list; the row is removed from Postgres immediately and the note disappears from the list right away (hard delete, no `deletedAt`)
- `deleteNote` Server Action in `src/actions/notes.ts` returns the `{ success, data, error }` shape and revalidates `/`
- Each note in `NoteList` gets a Delete control with pending/disabled state and a user-friendly error message on failure
- Works for every visitor — no auth or per-user filtering (hard rule 7)
- Unit tests (Vitest) cover the action and any new utility; `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Notes

<!-- Any extra notes -->

spec: context/features/delete-note.md

## History

<!-- Keep this updated. Newest first -->

- **Validate note input** — Zod schema in `src/lib/note-validation.ts` trims and caps `title` (100) / `body` (2000), rejects empty/whitespace-only input server-side in `createNote`, adds `maxLength`/`required` and field-level messages in `NoteForm`; `zod` is now a direct dependency — spec: context/features/validate-note-input.md
- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
