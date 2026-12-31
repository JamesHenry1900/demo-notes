# Demo Notes — v1 Product Specification

**Status:** Draft v1 | **Scope:** Web app only | **Authoritative schema:** `prisma/schema.prisma`

## 1. Overview

Demo Notes is a tiny, throwaway notes app built to exercise the full project lifecycle — bootstrap, feature loop, release — on something small enough to finish quickly. It is for the project owner and anyone following the demo; it is not a product with users to grow. The one problem it solves is having a place to jot a note and see it again: a visitor types a title and a body, hits save, and the note appears at the top of the list.

The whole app is one screen. The list is shared — there is no auth and no notion of a user, so every visitor sees the same notes. That is deliberate: it keeps the scope to a single entity and a single flow so the lifecycle, not the product, is what gets tested.

The one interaction worth getting right is deletion: deleting a note removes it right away, but a 5-second Undo lets you bring it back before it is gone for good.

## 2. Goals & Non-Goals

### Goals
- Save a note (title + body) and see it at the top of the list immediately
- List all notes newest first, persisted in Postgres across refreshes
- Delete a note with a 5-second Undo that restores it
- Ship v1 through the full `/feature` loop and cut it with `/release`
- Keep the codebase small enough to review in one sitting

### Non-Goals (explicit, deliberate v1 cuts)
- No auth, accounts, or per-user notes — one shared global list
- No tags, search, or editing a saved note
- No billing, AI, or file uploads
- No pagination, soft-delete/trash, or undo that survives a page refresh
- No mobile app, API for third parties, or offline support

## 3. User Stories & Primary Flows

1. **Save a note** — As a visitor, I need to write a title and a body and save it → I fill the form at the top of the page, submit, and the note appears at the top of the list with its title, body and creation time.
2. **See my notes** — As a visitor, I need to see the notes I (and others) saved → I open `/` and see every note newest first, loaded from Postgres on each visit.
3. **Undo a delete** — As a visitor, I need to take back a delete I did by mistake → I click Delete on a note; it disappears and an Undo control shows for 5 seconds; clicking Undo within the window puts the note back (same `id`, title, body and original position); letting the window lapse leaves it permanently deleted.

### The spine

Open `/` → type a title and body → save → the note lands at the top of the newest-first list → click Delete on any note → an Undo control appears for 5 seconds → click Undo to restore it, or wait and it is gone.

## 4. Killer Features

1. **5-second Undo on delete** — a hard delete that can be taken back within 5 seconds by re-creating the note from the details held in the browser.
2. **One-screen capture** — title + body form and the newest-first list on the same page; no navigation.

### Explicitly *not* features in v1

Auth, accounts, per-user lists, tags, search, edit, billing, AI, uploads, pagination, soft delete / trash, undo beyond 5 seconds, shadcn/ui components.

## 5. Entity Model

**Authoritative source: `prisma/schema.prisma`. If this section and the schema disagree, the schema wins.**

One entity, `Note`:

- `id` — unique identifier (cuid/uuid), generated on create
- `title` — required text, trimmed, short (see §6 limits)
- `body` — required text, trimmed, longer (see §6 limits)
- `createdAt` — server-generated timestamp (UTC), used for newest-first ordering

No relations, no owner column, no `deletedAt`: the list is global and deletion is a hard delete. Undo re-creates the row with the **original `id`**, `title`, `body` and `createdAt`, so it returns to its old place in the list; a second Undo of the same snapshot hits the primary key (Prisma `P2002`) and is treated as a silent no-op (`alreadyExists`). `Note` accepts an explicit `id` and `createdAt` on create for that restore path.

## 6. Hard Rules

Non-negotiable acceptance criteria. Violations are bugs, not tradeoffs.

1. Saving a note requires a non-empty trimmed `title` and a non-empty trimmed `body`; invalid input is rejected server-side and shown to the user.
2. `title` is capped at 100 characters and `body` at 2,000 characters (enforced in the form and validated server-side).
3. The list is ordered newest first by `createdAt` descending (ties broken by `id` descending) and reads from Postgres on every page load.
4. Deleting a note removes the row immediately; the note disappears from the list right away.
5. After a delete, an Undo control is available for 5 seconds; clicking it within the window re-creates the note with its **original `id`**, title, body and `createdAt`, and it returns to its original place in the list; a second Undo of the same snapshot is a silent no-op (Prisma `P2002` → `alreadyExists`).
6. After the 5-second window the note is permanently gone and cannot be restored.
7. There is no auth and no per-user filtering: every visitor sees and can delete every note.
8. All notes live on a single page at `/`; there are no other routes.
9. Production migrations run in the Vercel build per ADR 0001; `npm run build` never touches the database.

## 7. Tech Stack & Architecture Decisions

| Layer | Choice |
|---|---|
| Framework | Next.js 16, App Router, TypeScript |
| Database | Postgres (Neon) |
| ORM | Prisma 7 — migrations only |
| Auth | None in v1 (shared global list) |
| UI | Tailwind v4 only — no shadcn/ui |
| Deploy | Vercel |

Mutations (save, delete, undo) are Server Actions returning the `{ success, data, error }` shape; the page is a server component that reads notes directly with Prisma. The 5-second window is client-side state on the list component.

## 8. Deferred / Roadmap

Not in v1. Listed so they stay out.

- **Auth / per-user notes** — revive when the demo stops being throwaway
- **Edit a note** — revive when notes are worth correcting
- **Tags** — revive when the list outgrows one screen
- **Search** — revive when the list outgrows one screen
- **Soft delete / trash** — revive when Undo must survive a refresh (adds `deletedAt` + cleanup)
- **Undo longer than 5 seconds / server-side restore** — revive with soft delete
- **Pagination / infinite scroll** — revive when the list outgrows one screen
- **Billing, AI, uploads** — out of scope for the demo entirely
- **shadcn/ui components** — revive if the demo becomes a UI reference

## 9. Success Metrics & v1 Done Definition

**v1 is done when**
- A visitor can save a note (title + body) and it appears at the top of the list
- The list shows all notes newest first and survives a refresh
- Deleting a note removes it immediately and offers a 5-second Undo; Undo restores it in its original place (same `id`, title, body, timestamp), and after 5 seconds it is permanently gone
- Input validation rejects empty or over-limit title/body
- `npm run test`, `npm run lint`, `npm run build` pass, and `npx tsc --noEmit` is clean
- The app is deployed to Vercel production with migrations applied by the build (ADR 0001)
- v1 is tagged through `/release`

Metrics (for a throwaway demo, these are process checks, not product KPIs): every milestone shipped through `/feature next` → `/feature complete`; `v1.0.0` tagged and released via `/release`.

## 10. Assumptions

1. One shared global list, no auth: anyone with the URL can add or delete any note.
2. Demo data is disposable — no backups, retention or privacy requirements.
3. One screen at `/` covers everything; no separate note detail page.
4. Undo state lives in the browser for the 5-second window: refreshing or closing the tab during the window forfeits Undo (and the note stays deleted).
5. Timestamps are generated server-side in UTC and displayed in the viewer's local time.
6. Traffic is negligible, so the list is unpaginated and fetched in full.
7. The first milestone creates `prisma/schema.prisma` and the initial migration; until then §5 is a proposal.
8. Undo re-creates the note with its original `id` and `createdAt`; a second Undo of the same snapshot is a silent no-op (`P2002` → `alreadyExists`).

## 11. Open Risks

**R1 — Anyone can delete anything.** With no auth and a shared list, a visitor can wipe the demo. Impact: lost demo data. Mitigation: accepted for a throwaway demo; no further mitigation in v1.

**R2 — Undo restore can fail.** The restore action re-inserts the note from the client-held snapshot; a validation or database failure leaves the note gone. Impact: failed Undo. Mitigation: hold `id`, `title`, `body` and `createdAt` in client state for the 5-second window, validate the snapshot against `noteSnapshotSchema`, show an error on failure, and treat `alreadyExists` (the snapshot was already restored) as a silent no-op.

**R3 — Closing the tab during the 5-second window.** Because the delete is immediate and hard, a refresh or tab close inside the window loses the ability to undo. Impact: an accidental delete cannot be recovered. Mitigation: documented assumption (§10.4); soft delete is the deferred fix (§8).

**R4 — First deploy fails without `DIRECT_URL`.** Production migrations run inside the Vercel build (ADR 0001); if `DIRECT_URL` is missing in the Vercel Production environment, the build fails. Impact: blocked deploy. Mitigation: set `DIRECT_URL` (unpooled, production branch) before the first production deploy; previews skip migrations.