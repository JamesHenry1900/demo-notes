# Undo a delete within 5 seconds

<!-- Feature Name -->

## Status

<!-- Not Started|InProgress|Completed -->

In Progress

## Goals

<!-- Goals & requirements -->

- After a delete, an Undo control is available for 5 seconds
- Clicking Undo within the window re-creates the note with its original title, body and `createdAt`, and it returns to its original place in the newest-first list
- After the 5-second window the note is permanently gone and Undo is no longer offered
- Undo reuses the existing validation (same Zod schema / limits) and `noteSnapshotSchema`; failures are shown to the user and do not crash the page
- Unit tests (Vitest) cover the new action and helpers; `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Notes

<!-- Any extra notes -->

spec: context/features/undo-delete.md

## History

<!-- Keep this updated. Newest first -->

- **Delete a note** — `deleteNote` Server Action in `src/actions/notes.ts` validates a non-empty `id` (`validateNoteId` in `src/lib/note-validation.ts`, Zod), hard-deletes via Prisma, revalidates `/`, and returns the deleted row as a `NoteSnapshot`; `NoteList` is now a client component with a per-row Delete button (`aria-label="Delete note: <title>"`, disabled while pending) and a `role="alert"` error message; snapshot mapper + `noteSnapshotSchema` live in `src/lib/note-snapshot.ts`; Vitest covers the action, id validation, and snapshot schema/mapper — spec: context/features/delete-note.md
- **Validate note input** — Zod schema in `src/lib/note-validation.ts` trims and caps `title` (100) / `body` (2000), rejects empty/whitespace-only input server-side in `createNote`, adds `maxLength`/`required` and field-level messages in `NoteForm`; `zod` is now a direct dependency — spec: context/features/validate-note-input.md
- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
