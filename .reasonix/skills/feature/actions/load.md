# Load Action

1. Check $ARGUMENTS (after "load"):
   - Single word (filename): look for `context/features/{name}.md`, then `context/fixes/{name}.md`
     - Found in features/ → kind = feature, branch = feature/<name>
     - Found in fixes/ → kind = fix, branch = fix/<name>
     - Found in neither → error: "spec not found in context/features/ or context/fixes/"
   - Multiple words: inline description → generate Goals from the text; kind = one-off, branch = fix/<name>
   - Empty: error — "load" requires a spec filename or feature description

2. Update current-feature.md:
   - H1: `# Current Feature: <Feature Name>`
   - `## Status`: `Not Started`
   - `## Goals`: bullets from the spec (or generated from the description)
   - `## Notes`: spec path (if any), `kind: feature|fix|one-off`, `branch: <branch name>`
   - `## History` untouched

3. Commit planning files on main:
   - `git add context/current-feature.md` + the spec file if one exists
   - `git commit -m "chore: load <name>"` → `git push`
   - If there are unrelated uncommitted changes, stop and ask first.

4. Confirm loaded: print H1, goals, spec path (if any), kind, and branch name for start.