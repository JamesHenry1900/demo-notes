# Save a note and see it listed — Spec

**Roadmap:** 1. **Save a note and see it listed** — first slice: nothing exists yet; every later milestone depends on a persisted note and the `/` screen — spec: context/features/save-and-list-notes.md
**Branch:** feature/save-and-list-notes

## Goal

A visitor can type a title and a body, save the note, and see it at the top of a newest-first list that is persisted in Postgres and survives a refresh.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [ ] `prisma/schema.prisma` defines `Note` with `id`, `title`, `body`, `createdAt`, and an initial migration exists in `prisma/migrations/` (created with `prisma migrate dev`)
- [ ] `/` renders a save-note form (title field + body field + save button) and the notes list on the same page
- [ ] Submitting the form saves the note to Postgres through a Server Action and the new note appears at the top of the list without a manual reload
- [ ] The list is ordered newest first by `createdAt` descending, ties broken by `id` descending
- [ ] Each list item shows the note's title, body and creation time (rendered in the viewer's local time)
- [ ] Reloading `/` shows the persisted notes in the same newest-first order
- [ ] With zero notes, the page shows an empty-state message instead of a blank list
- [ ] The Server Action catches errors and returns `{ success, data, error }`; a failure shows a user-friendly message and does not crash the page
- [ ] `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Edge cases

- First visit with an empty database (empty state)
- Two notes created in the same millisecond — `id` descending breaks the tie deterministically
- Bodies with newlines and unicode render correctly
- Database unreachable during save — error returned and shown, form stays usable
- Double-clicking save does not create duplicate notes (disable the button while pending)
- Very long title or body — no validation in this slice (see Out of scope); the column types must still accept what the form sends

## Out of scope

- Input validation and length caps (empty title/body, 100/2,000 char limits) — milestone 2
- Deleting notes and Undo — milestones 3 and 4
- Auth, per-user notes, tags, search, edit, pagination, soft delete

## Notes

- Stack per `context/project-overview.md` §7 and `context/coding-standards.md`: Next.js 16 App Router + TypeScript, Prisma 7 (migrations only, `prisma migrate dev`, `DIRECT_URL ?? DATABASE_URL` precedence per ADR 0001), Tailwind v4 (CSS `@theme` only — no `tailwind.config.*`), Server Actions returning `{ success, data, error }`.
- `src/app/page.tsx` is a server component that reads notes directly with Prisma; the list + form live on that one screen.
- `Note` has no owner and no `deletedAt` (shared global list, hard delete later).
- `createdAt` is server-generated in UTC.
- Production migrations run in the Vercel build per ADR 0001; `npm run build` must never touch the database.
- Unit tests (Vitest) cover the server action and ordering helper only — no component tests.
