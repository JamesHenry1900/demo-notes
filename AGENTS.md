# Demo Notes

Demo Notes is a tiny, throwaway notes app built to exercise the full project lifecycle end to end. A visitor saves a note (title + body), sees all notes listed newest first, and can delete a note with a 5-second Undo that restores it. There is no auth, tags, search, edit, billing, AI or uploads — it exists to shake out the starter kit's workflow from bootstrap to release.

## Context Files

Read the following to get the full context of the project:

- @context/project-overview.md
- @context/roadmap.md — ordering only; overview owns scope, features/ owns how
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md

## Commands

- **Dev server**: `npm run dev` (runs on http://localhost:3000)
- **Build**: `npm run build`
- **Production server**: `npm run start`
- **Lint**: `npm run lint`
- **Unit tests**: `npm run test` (single run), `npm run test:watch` (watch mode) — server actions and utilities only