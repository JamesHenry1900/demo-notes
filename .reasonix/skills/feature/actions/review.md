# Review Action

1. Read current-feature.md to understand the goals
2. Review all code changes made for this feature
3. Check for:
   - ✅ Goals met
   - ❌ Goals missing or incomplete
   - ⚠️ Code quality issues or bugs
   - 🚫 Scope creep (code beyond goals)
4. For each acceptance item in the spec file (`context/features/<name>.md`):
   - Mark `[x]` when verified by code, tests, build, or captured evidence (probe output, or a manual browser check the user has confirmed).
   - Leave `[ ]` and note why when it cannot be verified (e.g. a manual browser check not yet performed).
   - Update the spec file before giving the verdict. Do not tick an item on assumption — only on evidence.
5. Final verdict: Ready to complete (all items `[x]`) or needs changes (list which items remain `[ ]` and what is needed).