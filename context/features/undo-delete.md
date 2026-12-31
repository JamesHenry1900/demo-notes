# Undo a delete within 5 seconds — Spec

**Roadmap:** 1. **Undo a delete within 5 seconds** — depends on delete and reuses the validation when re-creating the note — spec: context/features/undo-delete.md
**Branch:** feature/undo-delete

## Goal

After a visitor deletes a note, an Undo control is offered for 5 seconds; clicking it re-creates the note with its original title, body and `createdAt` so it returns to its original place in the newest-first list. When the 5 seconds lapse, the note is permanently gone and Undo is no longer offered.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [ ] `src/actions/notes.ts` exports a `restoreNote(snapshot: unknown)` Server Action (`"use server"`) returning `ActionResult<NoteSnapshot>` in the `{ success, data, error }` shape
- [ ] `restoreNote` validates its input with the existing `noteInputSchema` (same trimmed, non-empty, 100 / 2,000 caps) and `noteSnapshotSchema` from `src/lib/note-snapshot.ts` (id/title/body non-empty, `createdAt` ISO datetime) before touching Prisma; invalid input returns `{ success: false, data: null, error }` with a user-friendly message and never calls `prisma.note.create`
- [ ] `restoreNote` re-creates the row with the snapshot's `title`, `body` and original `createdAt` (so it keeps its old position in the list), calls `revalidatePath("/")` on success, and returns the new row as a `NoteSnapshot`; a Prisma failure is caught, logged with `console.error`, and returns `{ success: false, data: null, error: NOTE_MESSAGES.generic }`
- [ ] After a successful delete, `NoteList` keeps the returned snapshot in client state and shows an Undo control for 5 seconds (one shared undo slot — deleting another note replaces the previous snapshot and restarts the 5-second window)
- [ ] Clicking Undo within the window calls `restoreNote` with the held snapshot, and the note reappears in its original place (same `title`, `body` and timestamp) without a full page reload
- [ ] After the 5-second window the Undo control disappears, the held snapshot is discarded, and the note cannot be restored (a later click is impossible; the control is gone)
- [ ] While a restore is in flight the Undo control is disabled (`Restoring...`); a successful restore clears the Undo control and any delete error
- [ ] A failed restore shows a user-friendly `role="alert"` message and the note stays deleted; the page does not crash
- [ ] The 5-second timer is cleared on unmount / when replaced / after Undo so no state updates fire after the window closes
- [ ] Unit tests (Vitest) cover `restoreNote` (valid snapshot re-creates with original title/body/createdAt and returns the new snapshot; invalid input rejected without a database call; Prisma failure returns the generic error) — the existing `create` mock in `src/actions/notes.test.ts` is reused
- [ ] The countdown/expiry logic is a testable helper in `src/lib/` (e.g. `UNDO_WINDOW_MS = 5000` + `isWithinUndoWindow(deletedAt, now)` or an equivalent pure function) and has Vitest coverage
- [ ] `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Edge cases

- Undo clicked at exactly 5,000 ms — treated as expired (window is `< 5,000 ms` between delete completion and click); 4,999 ms is accepted
- Timer fires while the Undo control is focused — the control is removed and the snapshot discarded
- Second delete while an Undo is pending — the previous snapshot is dropped and replaced by the new one; only the most recent delete can be undone
- Restore while the delete's revalidation refresh is still in flight — restoring revalidates `/` again so the list ends up consistent
- Duplicate title/body — allowed; the restored note is a new row with a new `id` and the original `createdAt` (documented in `project-overview.md` §5 and §11 R2)
- Snapshot tampered with in the client (empty title/body, missing `createdAt`, non-ISO date, oversized title/body) — rejected server-side before Prisma is called
- Against a note with newlines/unicode — restored byte-for-byte (`title`, `body` unchanged)
- Database unreachable on Undo — generic `role="alert"` error, note stays deleted, Undo control is gone after the window
- Refreshing or closing the tab during the 5 seconds — the Undo state is client-only, so it is forfeited and the note stays deleted (`project-overview.md` §10.4 / §11 R3)

## Out of scope

- Soft delete / `deletedAt` column, trash, or Undo that survives a refresh — deferred in `context/roadmap.md`
- Server-side restore after the window, longer than 5 seconds, or restoring another visitor's deleted note
- Toast notifications — no toast system exists; render the Undo control and error inline with `role="alert"` like the delete error
- Editing notes, auth, per-user filtering, tags, search, pagination
- Schema or column changes / a new migration — the `Note` model already supports re-inserting with an explicit `createdAt`
- Component tests (Vitest is unit tests only per `context/ai-interaction.md`)

## Notes

- Hard rules 5 and 6 in `context/project-overview.md` §6 are the source of truth: Undo is available for 5 seconds and re-creates the note with its original `title`, `body` and `createdAt`; after the window the note is permanently gone.
- `deleteNote` already returns the deleted row as a `NoteSnapshot` (`src/lib/note-snapshot.ts`, `noteSnapshotSchema`) — hold that snapshot in `NoteList`'s client state; nothing needs to be re-fetched from the database to offer Undo.
- Keep `restoreNote` in `src/actions/notes.ts` (the `"use server"` file only exports async functions), reusing `noteInputSchema` and `noteSnapshotSchema`; the restored row gets a new `id` from Prisma, which is not observable in v1.
- The 5-second window is client-side state per `project-overview.md` §7; keep the duration and the expiry check in a small pure helper so Vitest can test it (component tests are out of scope).
- `NoteList` keeps its per-row pending set and the `role="alert"` error banner; the Undo control can live next to the error banner or as a fixed banner with a countdown label — pick the simplest inline option consistent with the existing zinc Tailwind styling.
- Unit tests only (no component tests) per `context/ai-interaction.md`.
- `npm run build` must never touch the database (ADR 0001).
