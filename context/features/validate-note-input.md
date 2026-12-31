# Validate note input — Spec

**Roadmap:** 1. **Validate note input** — depends on the save flow; rejects invalid notes before delete/undo build on it — spec: context/features/validate-note-input.md
**Branch:** feature/validate-note-input

## Goal

A visitor cannot save a note with an empty or whitespace-only title or body, or one over the 100 / 2,000 character caps — the form explains what is wrong before submitting, the Server Action rejects invalid input server-side, and valid notes are stored trimmed.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [ ] `src/lib/note-validation.ts` exports the limits (`TITLE_MAX_LENGTH = 100`, `BODY_MAX_LENGTH = 2000`) and a Zod schema that trims `title` and `body`, requires them non-empty and within those caps
- [ ] `createNote` validates its input with that schema before touching Prisma; invalid input never calls `prisma.note.create` and returns `{ success: false, data: null, error }` with a user-friendly message saying what is wrong
- [ ] Valid input is persisted trimmed (leading/trailing whitespace removed from both `title` and `body`)
- [ ] The form enforces the same limits client-side (`maxLength` on title/body, required non-empty) and shows field-level error messages without calling the Server Action when input is invalid
- [ ] A server-side validation failure is shown in the form as a user-friendly message; the page does not crash and the entered text is kept
- [ ] Bodies containing newlines and unicode within the limits save and render correctly
- [ ] `zod` is listed as a direct dependency in `package.json` (confirmed with `package-lock.json`)
- [ ] Unit tests (Vitest) cover the schema — empty, whitespace-only, exactly-at-limit, one-over-limit, trimming, unicode — and the `createNote` rejection path with mocked Prisma
- [ ] `npm run test`, `npm run lint`, `npm run build` pass and `npx tsc --noEmit` is clean

## Edge cases

- Title or body containing only spaces/newlines — rejected as empty after trimming
- Exactly 100 / 2,000 characters after trimming — accepted; 101 / 2,001 — rejected
- Leading/trailing whitespace — trimmed before measuring and before storing
- Non-string, missing or `null` fields — rejected without a database call
- Database unreachable during save — still returns the existing generic error, distinct from validation messages
- Emoji / characters outside the BMP count as two UTF-16 code units in JavaScript string length — accepted as-is, no special-casing

## Out of scope

- Deleting notes and Undo — next milestones; the schema is exported so undo can reuse it when re-creating a note
- Editing a note, auth, tags, search, pagination
- Schema/column changes or a new migration — the existing `title`/`body` columns already accept the validated values
- HTML sanitization (React escapes rendered text), rate limiting / spam protection
- Per-field validation errors returned from the Server Action — the action keeps the single `error` string in `{ success, data, error }`

## Notes

- Hard rules 1 and 2 in `context/project-overview.md` §6 are the source of truth for the rules.
- `context/coding-standards.md` says "Validate all inputs with Zod" — `zod` is currently only a transitive Prisma dependency, so this milestone adds it as a direct dependency.
- Keep the validation schema in `src/lib/note-validation.ts` (not inside the `"use server"` file) so Vitest can test it directly and the form can import the limit constants for `maxLength` and messages.
- Share user-facing validation messages from `src/lib/note-messages.ts` or the validation module so the form and the Server Action say the same thing.
- `createNote` keeps returning `{ success, data, error }` and keeps its try/catch; validation runs before the `try` around Prisma.
- Unit tests only (no component tests) per `context/ai-interaction.md`.
- `npm run build` must never touch the database (ADR 0001).
