# Complete Action

1. Verify every Goal is met and the spec's acceptance checklist is fully ticked (`[x]`).
   - If no spec file exists (inline one-off), treat the Goals in `context/current-feature.md` as the checklist.
   - If items are unticked because `/feature review` was not run, verify each against the evidence yourself (code, tests, build, captured checks) and tick the verified ones.
   - Stop and report only for items that cannot be verified (e.g. a manual browser check not yet performed).
   - Ask permission to commit.
2. Stage only the files touched by this feature (never `git add -A`). Commit with a descriptive message.
3. Switch to `main` and merge the feature branch with `--no-ff` (no push yet).
4. Delete the local feature branch (`git branch -d`, safe delete).
5. Flip the completed milestone in `context/roadmap.md`:
   - Move the matching milestone line from `## Open` to `## Done` (match by milestone name / H1).
   - Fail-soft: if `context/roadmap.md` is missing OR no matching row exists (a fix or one-off, not a roadmap milestone), print a note and continue — History is still updated.
6. Reset `current-feature.md`:
   - Change H1 back to `# Current Feature`
   - Clear Goals and Notes sections (keep placeholder comments)
   - Set Status to `Not Started`
   - Add the feature summary to the **top** of `## History` (newest first)
7. Commit the reset + roadmap flip in one commit: `chore: reset current-feature.md after completing [feature]`
8. Push `main` to origin ONCE (single push with all changes)
9. If the feature branch was previously pushed, delete it from origin