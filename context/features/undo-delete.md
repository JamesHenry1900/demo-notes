# Undo a delete within 5 seconds — Spec

**Roadmap:** 1. **Undo a delete within 5 seconds** — depends on delete and reuses the validation when re-creating the note — spec: context/features/undo-delete.md
**Branch:** feature/undo-delete

## Goal

After a visitor deletes a note, an Undo control is offered for 5 seconds; clicking it re-creates the note with its original `id`, title, body and `createdAt` so it returns to its original place in the newest-first list. When the 5 seconds lapse, the note is permanently gone and Undo is no longer offered. Undoing the same snapshot twice is a silent no-op — the original `id` already exists again.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [x] `src/actions/notes.ts` exports a `restoreNote(snapshot: unknown)` Server Action (`"use server"`) returning `ActionResult<NoteSnapshot>` in the `{ success, data, error }` shape
- [x] `restoreNote` validates its input with the existing `noteInputSchema` (same trimmed, non-empty, 100 / 2,000 caps) and `noteSnapshotSchema` from `src/lib/note-snapshot.ts` (id/title/body non-empty, `createdAt` ISO datetime) before touching Prisma; invalid input returns `{ success: false, data: null, error }` with a user-friendly message and never calls `prisma.note.create`
- [x] `restoreNote` re-creates the row with the snapshot's original `id`, `title`, `body` and `createdAt` — `prisma.note.create({ data: { id: snapshot.id, title: snapshot.title, body: snapshot.body, createdAt: new Date(snapshot.createdAt) } })` — calls `revalidatePath("/")` on success, and returns the row as a `NoteSnapshot` with the same `id`; a Prisma failure is caught, logged with `console.error`, and returns `{ success: false, data: null, error: NOTE_MESSAGES.generic }`
- [x] Prisma P2002 (unique violation — the `id` already exists, e.g. a double Undo) is detected in `restoreNote` and returns `{ success: false, data: null, error: "alreadyExists" }`; the client treats `alreadyExists` as a silent no-op (clears the Undo control, shows no error, and no duplicate note is created)
- [x] After a successful delete, `NoteList` keeps the returned snapshot in client state and shows an Undo control for 5 seconds (one shared undo slot — deleting another note replaces the previous snapshot and restarts the 5-second window)
- [x] Clicking Undo within the window calls `restoreNote` with the held snapshot, and the note reappears in its original place (same `id`, `title`, `body` and timestamp) without a full page reload
- [x] After the 5-second window the Undo control disappears, the held snapshot is discarded, and the note cannot be restored (a later click is impossible; the control is gone)
- [x] While a restore is in flight the Undo control is disabled (`Restoring...`); a successful restore clears the Undo control and any delete error
- [x] A failed restore shows a user-friendly `role="alert"` message and the note stays deleted; the page does not crash (an `alreadyExists` no-op is not a failure and shows no error)
- [x] The 5-second timer is cleared on unmount / when replaced / after Undo so no state updates fire after the window closes
- [x] Unit tests (Vitest) cover `restoreNote`: a valid snapshot re-creates with the original `id`, `title`, `body` and `createdAt` (passed as a `Date`) and returns the same-`id` snapshot; a Prisma P2002 failure returns `{ success: false, data: null, error: "alreadyExists" }`; an invalid snapshot is rejected without a database call; any other Prisma failure returns the generic error — the existing `create` mock in `src/actions/notes.test.ts` is reused
- [x] The countdown/expiry logic is a testable helper in `src/lib/` (e.g. `UNDO_WINDOW_MS = 5000` + `isWithinUndoWindow(deletedAt, now)` or an equivalent pure function) and has Vitest coverage
- [x] `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Edge cases

- Undo clicked at exactly 5,000 ms — treated as expired (window is `< 5,000 ms` between delete completion and click); 4,999 ms is accepted
- Timer fires while the Undo control is focused — the control is removed and the snapshot discarded
- Second delete while an Undo is pending — the previous snapshot is dropped and replaced by the new one; only the most recent delete can be undone
- Restore while the delete's revalidation refresh is still in flight — restoring revalidates `/` again so the list ends up consistent
- Restore keeps the original `id` — the row comes back with the same `id`, `title`, `body` and `createdAt` it had before the delete (same rule as the Bookmark CRUD demo; `project-overview.md` §5 still says "new id" and needs a follow-up to match)
- Double Undo / restoring a snapshot whose `id` already exists — Prisma P2002 → `{ success: false, data: null, error: "alreadyExists" }` → silent no-op on the client (no duplicate note, no error banner, Undo control cleared)
- Snapshot tampered with in the client (empty title/body, missing `createdAt`, non-ISO date, oversized title/body) — rejected server-side before Prisma is called
- Against a note with newlines/unicode — restored byte-for-byte (`title`, `body` unchanged)
- Database unreachable on Undo — generic `role="alert"` error, note stays deleted, Undo control is gone after the window
- Refreshing or closing the tab during the 5 seconds — the Undo state is client-only, so it is forfeited and the note stays deleted (`project-overview.md` §10.4 / §11 R3)

## Out of scope

- Soft delete / `deletedAt` column, trash, or Undo that survives a refresh — deferred in `context/roadmap.md`
- Server-side restore after the window, longer than 5 seconds, or restoring another visitor's deleted note
- Toast notifications — no toast system exists; render the Undo control and error inline with `role="alert"` like the delete error
- Editing notes, auth, per-user filtering, tags, search, pagination
- Schema or column changes / a new migration — the `Note` model already accepts an explicit `id` and `createdAt` on create
- Component tests (Vitest is unit tests only per `context/ai-interaction.md`)

## Notes

- Hard rules 5 and 6 in `context/project-overview.md` §6 are the source of truth: Undo is available for 5 seconds and re-creates the note with its original `title`, `body` and `createdAt`; after the window the note is permanently gone.
- `deleteNote` already returns the deleted row as a `NoteSnapshot` (`src/lib/note-snapshot.ts`, `noteSnapshotSchema`) — hold that snapshot in `NoteList`'s client state; nothing needs to be re-fetched from the database to offer Undo.
- Keep `restoreNote` in `src/actions/notes.ts` (the `"use server"` file only exports async functions), reusing `noteInputSchema` and `noteSnapshotSchema`; the restored row keeps the snapshot's original `id` — `prisma.note.create` gets `id`, `title`, `body` and `createdAt: new Date(snapshot.createdAt)` — so a restored note is indistinguishable from the deleted row and the returned snapshot has the same `id`.
- Detect Prisma P2002 (unique constraint on `id`) in the `catch` (`error.code === "P2002"` or `Prisma.PrismaClientKnownRequestError`) and return `{ success: false, data: null, error: "alreadyExists" }`; log nothing as a generic failure for it. Define the `alreadyExists` sentinel in `src/lib/note-messages.ts` (or share it with the client) so the component can compare against it instead of a literal.
- The 5-second window is client-side state per `project-overview.md` §7; keep the duration and the expiry check in a small pure helper so Vitest can test it (component tests are out of scope).
- `NoteList` keeps its per-row pending set and the `role="alert"` error banner; the Undo control can live next to the error banner or as a fixed banner with a countdown label — pick the simplest inline option consistent with the existing zinc Tailwind styling.
- Unit tests only (no component tests) per `context/ai-interaction.md`.
- `npm run build` must never touch the database (ADR 0001).
