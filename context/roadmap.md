# Roadmap

> Ordering only. Scope lives in `project-overview.md`; implementation lives in `features/`.

## Open

1. **Validate note input** — depends on the save flow; rejects invalid notes before delete/undo build on it — spec: context/features/validate-note-input.md
2. **Delete a note** — depends on the list and note identity — spec: context/features/delete-note.md
3. **Undo a delete within 5 seconds** — depends on delete and reuses the validation when re-creating the note — spec: context/features/undo-delete.md
4. **CI on push/PR: lint + unit tests + build** — tests only run on `v*` tags otherwise — spec: context/features/ci-checks.md
5. **Playwright e2e on the money path** — depends on CI + the CRUD flow — spec: context/features/e2e-money-path.md

## Deferred

- **Auth / per-user notes** — revives when: the demo stops being throwaway
- **Edit a note** — revives when: notes are worth correcting
- **Tags** — revives when: the list outgrows one screen
- **Search** — revives when: the list outgrows one screen
- **Soft delete / trash** — revives when: Undo must survive a refresh (adds `deletedAt` + cleanup)
- **Undo longer than 5 seconds / server-side restore** — revives when: soft delete / trash lands
- **Pagination / infinite scroll** — revives when: the list outgrows one screen
- **Mobile app** — revives when: the demo needs a native client
- **Third-party API** — revives when: a mobile or CLI client needs programmatic access
- **Offline support** — revives when: notes must work without a connection
- **Billing, AI, uploads** — revives when: the demo becomes a real product
- **shadcn/ui components** — revives when: the demo becomes a UI reference

## Done

- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
