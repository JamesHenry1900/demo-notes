---
name: release
description: Cut a release - pre-flight checks, version bump, changelog, commit, git tag and push
argument-hint: patch|minor|major|<version>|notes
---

# Release Workflow

Cuts a versioned release of Demo Notes by running the same loop every time:
verify `main` is releasable, bump the version, finalize `CHANGELOG.md`, commit,
tag and push in one go.

Follows `context/ai-interaction.md`: **ask before committing or pushing, and
never commit with failing tests or a failing build.**

## Working Files

- `package.json` + `package-lock.json` — the version number
- `CHANGELOG.md` — Keep a Changelog format (`## [Unreleased]` at the top)
- `context/roadmap.md` — `## Done` for the newest features (used when the
  `[Unreleased]` section is empty)
- the "v1 done definition" section of `context/project-overview.md`

## Task

Execute the release: `$ARGUMENTS`

### 0. Resolve the version

Parse `$ARGUMENTS`:

- `patch` | `minor` | `major` → bump the current version from `package.json`
  (`1.0.0` → patch `1.0.1`, minor `1.1.0`, major `2.0.0`).
- an explicit `x.y.z` → use it verbatim.
- `notes` → skip the bump and tag; just draft an `[Unreleased]` section in
  `CHANGELOG.md` from the commits since the last tag, then stop.
- empty → inspect what changed since the last tag and **suggest** the bump
  (`git log v<last>..HEAD --oneline`; new features/feat commits → minor, fixes
  only → patch, a deliberate breaking change → major), then ask the user to
  confirm before continuing.
- **first release** — if `git tag -l` is empty (no previous tag exists), skip
  the `v<last>..HEAD` diff and ask the user for an explicit version
  (e.g. `/release 1.0.0`) before continuing. Do not guess `1.0.0` silently.

Never guess silently: if the bump is ambiguous, ask.

### 1. Pre-flight checks

Stop and report if any fails (do not bump/tag on a broken tree):

1. On `main` and clean: `git status --short --branch` (if dirty or on another
   branch, stop and ask — work is still in progress).
2. In sync with origin: `git fetch --tags origin` then confirm `main` is not
   behind `origin/main`.
3. Tests, types, lint and build:
   ```bash
   npm run test
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
4. Migrations in sync: `npx prisma migrate status`.
5. Check whether there are new migrations since the last release
   (`git diff v<last>..HEAD --stat -- prisma/migrations`) — if any, print a
   note that migrations run inside the Vercel production build
   (`scripts/migrate-if-prod.mjs`, `VERCEL_ENV=production` only; previews
   skip), and that `DIRECT_URL` must be set in Vercel → Environment
   Variables → Production (unpooled, production DB branch) and as the
   `DIRECT_URL` GitHub repository secret for the manual
   `Migrate production database` workflow (`.github/workflows/migrate.yml`,
   `workflow_dispatch` only — manual emergency; no push trigger).

### 2. Finalize the changelog

`CHANGELOG.md` uses `## [Unreleased]` with `Added` / `Changed` / `Fixed` /
`Removed` subsections.

- If `[Unreleased]` has content: insert a new `## [Unreleased]` (empty, with its
  subsections) at the top, then rename the old section to
  `## [<version>] - <YYYY-MM-DD>` (today's UTC date).
- If `[Unreleased]` is empty: synthesize the entry from the latest
  `context/roadmap.md` `## Done` rows not already present in the changelog
  (or from `git log v<last>..HEAD --oneline` if there is no roadmap row).
  Keep lines short and user-facing — one bullet per feature or fix.
- Update the two link references at the bottom:
  ```markdown
  [Unreleased]: https://github.com/JamesHenry1900/demo-notes/compare/v<version>...HEAD
  [<version>]: https://github.com/JamesHenry1900/demo-notes/releases/tag/v<version>
  ```
  Keep the existing older version links.

### 3. Bump the version

```bash
npm version <version> --no-git-tag-version
```

This updates `package.json` and `package-lock.json` without committing or
tagging (we do those together below).

### 4. Review and ask

Show the user:

- the version being released (old → new),
- the changelog section being added,
- the files changing (`package.json`, `package-lock.json`, `CHANGELOG.md`),
- any post-deploy note (e.g. "this release has a new migration — run
  `prisma migrate deploy`").

Then ask: **"Commit and tag v<version> and push to main?"** Wait for the answer.

### 5. Commit, tag, push (only after confirmation)

```bash
git add package.json package-lock.json CHANGELOG.md
git commit -m "chore(release): v<version>"
git tag -a v<version> -m "Release v<version>"
git push origin main --follow-tags
```

Verify: `git status --short --branch` (clean, in sync) and
`git ls-remote --tags origin | grep v<version>` (tag on origin).

### 6. Hand off

Print:

- `v<version>` is tagged and pushed; Vercel deploys `main` automatically,
- the `Release` workflow (`.github/workflows/release.yml`) runs on the tag:
  it re-runs the tests and publishes a GitHub Release using this changelog
  section as the notes — tell the user to check the Actions tab if it fails,
- if migrations changed: they run inside the Vercel production build
  (`scripts/migrate-if-prod.mjs`, `VERCEL_ENV=production` only; previews
  skip). `DIRECT_URL` must be in Vercel → Environment Variables → Production
  (unpooled, production DB branch). The `Migrate production database`
  workflow (`.github/workflows/migrate.yml`) is `workflow_dispatch` only
  (manual emergency) and also needs the `DIRECT_URL` repository secret,
- the next dev step: add a milestone under `## Open` in `context/roadmap.md`
  and run `/feature next`.

## Rules

- Never push to a different branch than `main`.
- Never force-push, never move/delete an existing tag; if the tag exists, stop
  and ask.
- Do not commit if any pre-flight check failed.
- Do not edit `context/roadmap.md` here — releases do not change roadmap state.
- Keep the commit message exactly `chore(release): v<version>`.
- Only `package.json`, `package-lock.json` and `CHANGELOG.md` are staged here.