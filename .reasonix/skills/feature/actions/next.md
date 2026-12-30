# Next Action

Propose the next roadmap milestone, draft its spec, and commit the planning files on `main`.

## Steps

1. Read `context/roadmap.md` (or the roadmap file named in `AGENTS.md`).
2. Find the first `## Open` item whose dependencies/gates are met.
   - If `Open` is empty: say "Roadmap is empty — add milestones to context/roadmap.md" and stop.
   - If the first item has unmet dependencies, note why and take the next eligible one; stop if none.
3. Apply the "Splitting milestones" rule from `context/ai-interaction.md` to the milestone. If it looks too big (more than one distinct user outcome, >10–12 acceptance items, spans multiple subsystems, or part B depends on part A), propose the split before drafting — do not write a spec for the unsplit milestone.
4. Print: milestone name, the why-this-position line, the spec path (`context/features/<name>.md`), and whether a spec exists yet.
5. Ask the user to confirm: "Load this milestone and commit the planning files on main?"
6. On confirm:
   - Write `context/current-feature.md`: H1 = milestone name; `## Status` = `Not Started`; `## Goals` = the milestone's goal text; `## Notes` = `spec: context/features/<name>.md`; leave `## History` untouched.
   - If the spec is missing, draft `context/features/<name>.md` from `_TEMPLATE.md` — fill every placeholder (no `<...>`, no `- [ ] ...` left as-is).
   - Check `git status --porcelain`. If there are uncommitted changes outside the planning files, stop and ask — do not include them.
   - Commit only the planning files on `main` (include `context/roadmap.md` only if it changed, e.g. a split):
     `git add context/roadmap.md context/current-feature.md context/features/<name>.md`
     `git commit -m "chore: load <milestone name> milestone and draft its spec"`
     `git push`
   - Print the drafted spec in full so the user can review it before `/feature start`.
   - Hand off to `load` (or tell the user to run `/feature start` when ready).
7. Do not create the spec unasked. Do not edit `context/roadmap.md` status here — only `/feature complete` flips rows (splitting an item is allowed, flipping is not).