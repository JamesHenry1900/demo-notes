# Roadmap

> Ordering only. Scope lives in `project-overview.md`; implementation lives in `features/`.

## Open

1. **Save a note and see it listed** — first slice: nothing exists yet; every later milestone depends on a persisted note and the `/` screen — spec: context/features/save-and-list-notes.md
2. **Validate note input** — depends on the save flow from 1; rejects invalid notes before delete and undo build on it — spec: context/features/validate-note-input.md
3. **Delete a note** — depends on the list and note identity from 1; undo in 4 layers on top of this — spec: context/features/delete-note.md
4. **Undo a delete within 5 seconds** — depends on delete from 3 and reuses the validation from 2 when re-creating the note — spec: context/features/undo-delete.md
5. **Deploy v1 to production** — gate: all v1 slices (1–4) must exist before production deploy; gates `/release` — spec: context/features/production-deploy.md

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

- (empty)
