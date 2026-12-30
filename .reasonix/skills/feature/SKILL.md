---
name: feature
description: Manage current feature workflow - load, next, start, review, explain, test or complete
argument-hint: load|next|start|review|test|explain|complete
---

# Feature Workflow

Manages the full lifecycle of a feature from roadmap to merge.

## Working File

@context/current-feature.md

### File Structure

current-feature.md has these sections:

- `# Current Feature` - H1 heading with feature name when active
- `## Status` - Not Started | In Progress | Complete
- `## Goals` - Bullet points of what success looks like
- `## Notes` - Additional context, constraints, or details from spec
- `## History` - Completed features (newest first — insert at the top)

## Task

Execute the requested action: $ARGUMENTS

| Action     | Description                                                        |
| ---------- | ------------------------------------------------------------------ |
| `next`     | Propose the next Open roadmap milestone and load it                |
| `load`     | Load a feature spec or inline description                          |
| `start`    | Begin implementation, create branch                                |
| `review`   | Check goals met, code quality                                      |
| `test`     | Check for testable logic for server actions and utilities          |
| `explain`  | Document what changed and why                                      |
| `complete` | Commit, merge, flip roadmap row, reset, push once                  |

See [actions/](actions/) for detailed instructions.

If no action provided, explain the available options.