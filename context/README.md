# Context

These are the context files referenced by `AGENTS.md`. Only the root-level files are loaded into the AI's memory on startup. The subfolders contain files fed to the AI on demand via commands like `/feature` and `/research`.

- `project-overview.md` - Full project spec: features, data model, tech stack, UI/UX
- `roadmap.md` - Ordering only: what is built next and why (Open / Deferred / Done)
- `coding-standards.md` - Code conventions and rules
- `ai-interaction.md` - Workflow and communication guidelines
- `current-feature.md` - Living document tracking the feature currently being worked on
- `features/` - Feature spec files used with `/feature load <name>`
- `fixes/` - Fix spec files for bugs and issues
- `research/` - Research files used with the `/research` command
- `screenshots/` - UI screenshots used as visual references