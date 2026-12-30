# AI Interaction Guidelines

## Communication

- Be concise and direct
- Explain non-obvious decisions briefly
- Ask before large refactors or architectural changes
- Don't add features not in the project spec
- Never delete files without clarification

## Workflow

Vitest is configured for **unit tests only** — server actions and utilities. Component tests are out of scope.

The common workflow for every feature/fix:

1. **Next** — `/feature next` picks the first eligible Open milestone from `context/roadmap.md` and drafts its spec from `context/features/_TEMPLATE.md`
2. **Document** — `load` writes H1 + Goals + Notes into `context/current-feature.md`, Status `Not Started`
3. **Branch** — `start` creates `feature/<name>` or `fix/<name>`
4. **Implement** — implement the Goals one by one
5. **Test** — verify in the browser; run `npm run test` and `npm run build`
6. **Iterate** — change things if needed
7. **Commit** — only after build passes and everything works, with permission
8. **Merge** — merge to `main` (`--no-ff`)
9. **Delete branch** — after merge
10. **Review** — review AI-generated code periodically and on demand
11. **Complete** — `/feature complete` flips the roadmap row Open → Done, adds History (newest first), resets the slot, pushes once

Do NOT commit without permission and until the build and tests pass.

## Splitting milestones

A roadmap milestone is one vertical slice: one coherent user-visible outcome that can be built, tested and reviewed in a single feature loop.

Split a milestone when any of these is true:
- It has more than one distinct user-facing outcome (e.g. "sign in" AND "see a dashboard shell")
- Its spec would exceed ~10–12 acceptance items
- It spans more than one subsystem (DB schema + auth + UI + billing)
- The second part depends on the first being complete

Never split by horizontal layer ("set up database", "build UI") — each part must end with something a user can do or a tool being usable.

When drafting a spec, if it looks like it would need splitting, say so and propose the split before writing it.

## Branching

We will create a new branch for every feature/fix. Name branch **feature/[feature]** or **fix/[fix]**. Ask to delete the branch once merged.

## Commits

- Ask before committing (don't auto-commit)
- Use conventional commit messages (feat:, fix:, chore:, etc.)
- Keep commits focused (one feature/fix per commit)
- Never put "Generated With Claude" in the commit messages

## When Stuck

- If something isn't working after 2-3 attempts, stop and explain the issue
- Don't keep trying random fixes
- Ask for clarification if requirements are unclear

## Code Changes

- Make minimal changes to accomplish the task
- Don't refactor unrelated code unless asked
- Don't add "nice to have" features
- Preserve existing patterns in the codebase

## Code Review

Review AI-generated code periodically, especially for:

- Security (auth checks, input validation)
- Performance (unnecessary re-renders, N+1 queries)
- Logic errors (edge cases)
- Patterns (matches existing codebase?)