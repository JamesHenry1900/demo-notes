# CI on push/PR: lint + unit tests + build

<!-- Feature Name -->

## Status

<!-- Not Started|InProgress|Completed -->

In Progress

## Goals

<!-- Goals & requirements -->

- Every push to `main` and every pull request runs lint, unit tests and build, and shows a pass/fail check on the commit and the PR
- The workflow calls `npm run lint`, `npm run test` and `npm run build` with Node 24 and `npm ci` — the same commands the local gates use
- The CI build needs no repository secrets and never touches the database (ADR 0001), so it passes on a fresh checkout with no `.env`
- `release.yml` keeps its `v*` tag behaviour unchanged; `migrate.yml` stays manual (`workflow_dispatch`) only
- A failing lint, test or build fails CI; the result is visible without opening the Actions log
- No application code, schema or migration changes — CI only

## Notes

<!-- Any extra notes -->

spec: context/features/ci-checks.md

## History

<!-- Keep this updated. Newest first -->

- **Undo a delete within 5 seconds** — `restoreNote(snapshot: unknown)` Server Action in `src/actions/notes.ts` re-validates the held snapshot (`validateNoteSnapshot` = `noteSnapshotSchema` + `noteInputSchema`) before Prisma, re-creates the row with its original `id`, `title`, `body` and `createdAt`, revalidates `/`, and maps Prisma P2002 to the `alreadyExists` sentinel (`NOTE_MESSAGES.alreadyExists`) which the client treats as a silent no-op; `NoteList` keeps one client-side undo slot for 5 s (a newer delete replaces it and restarts the timer), disables the control with `Restoring...` while a restore is in flight, and clears the timer on unmount / replace / undo; window logic lives in `src/lib/undo-window.ts` (`UNDO_WINDOW_MS`, `undoRemainingMs`, `isWithinUndoWindow`, Vitest-covered) and `page.tsx` keeps `NoteList` mounted with zero notes so the Undo control outlives the last row — spec: context/features/undo-delete.md
- **Delete a note** — `deleteNote` Server Action in `src/actions/notes.ts` validates a non-empty `id` (`validateNoteId` in `src/lib/note-validation.ts`, Zod), hard-deletes via Prisma, revalidates `/`, and returns the deleted row as a `NoteSnapshot`; `NoteList` is now a client component with a per-row Delete button (`aria-label="Delete note: <title>"`, disabled while pending) and a `role="alert"` error message; snapshot mapper + `noteSnapshotSchema` live in `src/lib/note-snapshot.ts`; Vitest covers the action, id validation, and snapshot schema/mapper — spec: context/features/delete-note.md
- **Validate note input** — Zod schema in `src/lib/note-validation.ts` trims and caps `title` (100) / `body` (2000), rejects empty/whitespace-only input server-side in `createNote`, adds `maxLength`/`required` and field-level messages in `NoteForm`; `zod` is now a direct dependency — spec: context/features/validate-note-input.md
- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
