# Delete a note — Spec

**Roadmap:** 1. **Delete a note** — depends on the list and note identity — spec: context/features/delete-note.md
**Branch:** feature/delete-note

## Goal

A visitor can delete any note from the list; the row is removed from Postgres right away and the note disappears from the list immediately. Deleting is a hard delete — nothing is kept for later restore at this milestone — but the action returns the deleted row as a snapshot so the Undo milestone can re-create it with its original title, body and `createdAt`.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [ ] `src/actions/notes.ts` exports a `deleteNote(id: string)` Server Action (`"use server"`) returning `ActionResult<NoteSnapshot>` in the `{ success, data, error }` shape
- [ ] `deleteNote` validates `id` (non-empty string) before touching Prisma; an invalid id returns `{ success: false, data: null, error }` with a user-friendly message and never calls `prisma.note.delete`
- [ ] `deleteNote` calls `prisma.note.delete({ where: { id } })`, calls `revalidatePath("/")` on success, and returns the deleted row as a snapshot — `{ success: true, data: NoteSnapshot, error: null }` where `NoteSnapshot` is `{ id, title, body, createdAt }` with `createdAt` as an ISO string
- [ ] A snapshot mapper (`toNoteSnapshot`) and a Zod schema for `NoteSnapshot` (`id`, `title`, `body` as non-empty strings; `createdAt` as an ISO datetime string) live in `src/lib/note-snapshot.ts` (or alongside `toNoteSnapshot` in `src/lib/notes.ts`) — Undo will validate its client-held snapshot against this schema
- [ ] A database failure or unknown id (Prisma throws) is caught, logged with `console.error`, and returns `{ success: false, data: null, error: NOTE_MESSAGES.generic }` — the page does not crash
- [ ] Each note in `NoteList` has a Delete button labeled for that note (accessible name includes the note title or an `aria-label` referring to it), disabled while that note's delete is in flight
- [ ] Clicking Delete removes the row immediately: the note disappears from the list without a full page reload (Server Action success + refresh/revalidation updates the list)
- [ ] A failed delete shows a user-friendly error message (e.g. a `role="alert"` message in the list) and the note stays in the list
- [ ] Deleting the last note leaves the list in the existing empty state ("No notes yet") — no crash, no blank list
- [ ] Deleting a note does not affect other notes: their order (newest first, `createdAt` desc then `id` desc) is unchanged
- [ ] Any visitor can delete any note — no auth or per-user filtering (hard rule 7)
- [ ] Unit tests (Vitest) cover `deleteNote` (success calls `prisma.note.delete` with the id, revalidates `/`, and returns the deleted row as a snapshot; invalid id rejected without a database call; Prisma failure returns the generic error — the `delete` mock is added to the existing `src/actions/notes.test.ts` Prisma mock) and the snapshot schema/mapper (accepts a valid snapshot, rejects missing fields or a non-ISO `createdAt`)
- [ ] `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Edge cases

- Unknown or already-deleted id — Prisma throws (P2025); action catches it and returns the generic error, no crash
- Empty, whitespace-only, non-string, or missing `id` — rejected before Prisma is called
- Double click / rapid repeated clicks on Delete — button disabled while the request is in flight; a second delete of the same id fails gracefully
- Deleting while another delete is in flight — each note tracks its own pending state so other notes' buttons stay usable
- Database unreachable during delete — generic error message shown, note remains in the list
- Note body contains newlines/unicode — unaffected; delete works on `id` only
- Deleting the last remaining note — list falls back to the empty state
- Action invoked directly from the client with a bogus id — server-side validation and pruning to the generic error; `id` is never interpolated into SQL (Prisma parameterizes)

## Out of scope

- Undo within 5 seconds and re-creating the note from client-held details — the next milestone (`context/features/undo-delete.md`)
- Soft delete / `deletedAt` column or trash — deferred in `context/roadmap.md`
- A confirmation dialog before deleting — not in `project-overview.md`; Undo is the safety net
- Editing a note, auth, per-user filtering, tags, search, pagination
- Schema or column changes / a new migration — the `Note` model already supports hard delete
- Toasts — the codebase has no toast system yet; render the error inline with `role="alert"` like `NoteForm` does
- Component tests (Vitest is unit tests only per `context/ai-interaction.md`)

## Notes

- Hard rules 4 and 7 in `context/project-overview.md` §6 are the source of truth: deletion removes the row immediately and every visitor can delete every note.
- `src/actions/notes.ts` stays a `"use server"` file: only async functions are exported from it.
- Keep the validation of `id` in a small helper in `src/lib/` (e.g. alongside `note-validation.ts`) so Vitest can test it directly and the action stays short.
- `deleteNote` returns the deleted row as a `NoteSnapshot` — Prisma's `delete` returns the removed row, so serialize it with `toNoteSnapshot` — so the Undo milestone can hold it in client state and re-create the note with its original `title`, `body` and `createdAt`. Failure keeps `{ success: false, data: null, error }`.
- The snapshot Zod schema lives with the mapper (`src/lib/note-snapshot.ts`, or in `src/lib/notes.ts` alongside `toNoteSnapshot`) rather than in the `"use server"` file, so Vitest can test it directly and Undo can import it.
- `NoteList` becomes a client component (or a new client child for each row) to own the pending/error state; keep the list ordering in the server `page.tsx` so `sortNotesNewestFirst` stays the single ordering helper.
- Reuse `NOTE_MESSAGES.generic` for failures and add a delete-specific invalid-id message in `src/lib/note-messages.ts` if needed, matching the existing style.
- Unit tests only (no component tests) per `context/ai-interaction.md`.
- `npm run build` must never touch the database (ADR 0001).
