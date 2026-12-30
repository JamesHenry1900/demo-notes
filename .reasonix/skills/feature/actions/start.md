# Start Action

1. Read current-feature.md — verify Goals are populated
2. If empty, error: "Run /feature load or /feature next first"
3. Set Status to "In Progress"
4. Create and checkout the branch from the `branch:` value in Notes:
   - feature/<name> for features
   - fix/<name> for fixes and one-offs
   - If Notes has no `branch:` line, derive from the H1 heading (default feature/<slug>).
5. List the goals, then implement them one by one