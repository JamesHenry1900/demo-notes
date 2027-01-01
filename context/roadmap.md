# Roadmap

> Ordering only. Scope lives in `project-overview.md`; implementation lives in `features/`.

## Open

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

- **Playwright e2e on the money path** — `@playwright/test@^1.66.1` as a devDependency plus `"test:e2e": "node scripts/e2e-db.mjs && next build && playwright test"`; the `_e2e` guard lives in pure `src/lib/e2e-db.ts` (`E2E_DB_SUFFIX = "_e2e"`, `e2eDatabaseName`, `isE2eDatabaseName`, `deriveE2eDatabaseUrl`, `resolveE2eDatabaseUrls`, `assertE2eDatabaseUrl`, `redactDatabaseUrl`; Vitest-covered in `src/lib/e2e-db.test.ts`) and runs in the setup script before any SQL and in `playwright.config.ts` before the app server starts, so the production `neondb` is untouchable; `scripts/e2e-db.mjs` creates `neondb_e2e` over the Neon HTTP driver only when missing, runs `prisma migrate deploy` against it and clears `E2E_TRUNCATE_TABLES = ["Note"]` (idempotent, never drops, never `db push`); `playwright.config.ts` drives Chromium only on one worker against the production build (`next start -- --port 3100`, `reuseExistingServer: false`, `webServer.env.DATABASE_URL` = derived `_e2e` URL) and `e2e/notes.spec.ts` walks save → top of newest-first list → reload → delete → inline Undo banner → restore in its original place; a new `e2e` job in `.github/workflows/ci.yml` (`needs: checks`, job-level `concurrency: e2e-test-db` with `cancel-in-progress: false`, `DIRECT_URL`-secret-gated step output so a missing secret skips cleanly and visibly) runs the suite — `checks` job, app code, schema and migrations untouched; CI #5 green on PR #2 — spec: context/features/e2e-money-path.md
- **CI on push/PR: lint + unit tests + build** — `.github/workflows/ci.yml` (kit copy; workflow `CI`, job `checks`) runs on `push` to `main` (`branches: [main]`) and `pull_request` with `permissions: contents: read`, concurrency per workflow + ref with `cancel-in-progress: true`, `actions/checkout@v5` + `actions/setup-node@v5` (Node 24, npm cache), then `npm ci` → `npm run lint` → `npm run test` → `npm run build` as sequential steps; no secrets and no DB access (ADR 0001, build stays `next build`), `release.yml` (`v*` tags) and `migrate.yml` (`workflow_dispatch`) unchanged, branch protection stays a GitHub setting with `checks` as the required job — spec: context/features/ci-checks.md
- **Undo a delete within 5 seconds** — `restoreNote(snapshot: unknown)` Server Action in `src/actions/notes.ts` re-validates the held snapshot (`validateNoteSnapshot` = `noteSnapshotSchema` + `noteInputSchema`) before Prisma, re-creates the row with its original `id`, `title`, `body` and `createdAt`, revalidates `/`, and maps Prisma P2002 to the `alreadyExists` sentinel (`NOTE_MESSAGES.alreadyExists`) which the client treats as a silent no-op; `NoteList` keeps one client-side undo slot for 5 s (a newer delete replaces it and restarts the timer), disables the control with `Restoring...` while a restore is in flight, and clears the timer on unmount / replace / undo; window logic lives in `src/lib/undo-window.ts` (`UNDO_WINDOW_MS`, `undoRemainingMs`, `isWithinUndoWindow`, Vitest-covered) and `page.tsx` keeps `NoteList` mounted with zero notes so the Undo control outlives the last row — spec: context/features/undo-delete.md
- **Delete a note** — `deleteNote` Server Action in `src/actions/notes.ts` validates a non-empty `id` (`validateNoteId` in `src/lib/note-validation.ts`, Zod), hard-deletes via Prisma, revalidates `/`, and returns the deleted row as a `NoteSnapshot`; `NoteList` is now a client component with a per-row Delete button (`aria-label="Delete note: <title>"`, disabled while pending) and a `role="alert"` error message; snapshot mapper + `noteSnapshotSchema` live in `src/lib/note-snapshot.ts`; Vitest covers the action, id validation, and snapshot schema/mapper — spec: context/features/delete-note.md
- **Validate note input** — Zod schema in `src/lib/note-validation.ts` trims and caps `title` (100) / `body` (2000), rejects empty/whitespace-only input server-side in `createNote`, adds `maxLength`/`required` and field-level messages in `NoteForm`; `zod` is now a direct dependency — spec: context/features/validate-note-input.md
- **Save a note and see it listed** — `/` renders a `NoteForm` (client component) + newest-first `NoteList`; `createNote` Server Action in `src/actions/notes.ts` returns `{ success, data, error }` and revalidates `/`, ordering helper in `src/lib/notes.ts` (Vitest-covered), empty state for zero notes, creation time rendered in the viewer's local time — spec: context/features/save-and-list-notes.md
- **Tooling: Prisma + Vitest setup** — Prisma 7 + `@prisma/adapter-neon` with the `Note` model and initial migration (`prisma/migrations/20261230134727_init`), `src/lib/prisma.ts` singleton, `postinstall: prisma generate`, and Vitest 4 wired for unit tests (`test`, `test:watch`, `vitest.config.mts`) — spec: context/features/tooling-setup.md
