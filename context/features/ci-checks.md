# CI on push/PR: lint + unit tests + build — Spec

**Roadmap:** 1. **CI on push/PR: lint + unit tests + build** — tests only run on `v*` tags otherwise — spec: context/features/ci-checks.md
**Branch:** feature/ci-checks

## Goal

Every push to `main` and every pull request runs lint, unit tests and build in GitHub Actions and reports a pass/fail check on the commit and the pull request, so a broken build or a failing unit test is caught before merge instead of only at release-tag time.

## Acceptance checklist

Every item must be verifiable. This is the definition of done — `/feature complete`
must not run until all are checked and evidenced.

- [x] `.github/workflows/ci.yml` runs on `push` to `main` only (`branches: [main]`) plus `pull_request` (all branches via the PR, no path filter that could skip a PR) — the kit's proven shape: a feature-branch push alone does not trigger a run, the PR does
- [x] The workflow checks out the repo (`actions/checkout@v5`), sets up Node 24 with npm caching (`actions/setup-node@v5`, `node-version: 24`, `cache: npm`), and installs with `npm ci` — matching `release.yml` and `migrate.yml`
- [x] The workflow runs `npm run lint`, `npm run test` and `npm run build` as separate steps against the same Node 24 / `npm ci` setup, so the failing gate is visible from the PR check list
- [x] The job needs no repository secrets and passes on a fresh checkout with no `.env`: `npm run build` stays `next build` (ADR 0001, never touches the database) and unit tests mock Prisma — verify by running lint + test + build locally with no `DATABASE_URL` available to the build
- [x] A lint error, a failing Vitest test, or a build error each turns the run red — mechanical evidence: the `checks` job runs `npm run lint`, `npm run test` and `npm run build` as sequential steps with no `continue-on-error`, so any non-zero exit fails the job; the workflow uses no secrets and no `|| true` (the deliberately-broken-commit exercise was skipped as optional)
- [x] The job is named `checks` (that is the name a branch protection rule would require — not `ci`; `ci` is the workflow name)
- [x] `.github/workflows/release.yml` keeps its `v*` tag trigger and steps unchanged; `.github/workflows/migrate.yml` stays `workflow_dispatch` only
- [x] No application code, Prisma schema, migration, `package.json` dependency or `package.json` script changes — CI only (adding no new tooling is the default; if an action version is needed, reuse the versions already pinned in the other workflows)
- [x] `npm run test`, `npm run lint`, `npm run build` pass locally and `npx tsc --noEmit` is clean
- [x] The workflow runs green on the branch PR before merge, with each of the three steps visible as passed in the run log — evidenced by CI #1 (`pull_request` event, run 42s, `checks` green) on PR #1

## Edge cases

- Fork or Dependabot PR — the job runs with no secrets and a read-only token; since the build and tests need no secrets, it still passes
- PR with only docs/context changes — the workflow still runs (no path filter) so the required check is always reported
- `npm ci` on a lockfile that is out of sync with `package.json` — fails loudly rather than silently resolving
- A feature-branch push without a PR — does not trigger a run (`push` is filtered to `branches: [main]`); opening the PR is what triggers CI, and every subsequent push to that PR re-runs it
- Push to `main` (e.g. a merge) — triggers the `push` run; the same branch's PR run is keyed separately by `concurrency` (group per workflow + ref, `cancel-in-progress: true`), so stale runs are cancelled without cancelling the other event's run
- `postinstall: prisma generate` running during `npm ci` — the generated client is gitignored (`.gitignore` → `/src/generated/prisma`) and regenerated on install, so the committed tree stays clean
- Next.js / Turbopack cache — no `.next` cache is committed; a cold build in CI must pass (it is the same `next build` run in the local gates)
- `eslint` on a fresh clone — the generated Prisma client is ignored via `eslint.config.mjs` (`src/generated/**`), so lint does not depend on generated files being present

## Out of scope

- Playwright / e2e on the money path — the next milestone (`context/features/e2e-money-path.md`), which depends on this CI
- Vercel deploy hooks, preview environments, or any change to deployment
- Database migrations in CI or on PRs — production migrations stay in the Vercel build per ADR 0001 and `migrate.yml` stays manual/emergency
- Coverage reporting, Codecov, bundle-size budgets, dependency-review, CodeQL or other scans
- Branch protection / required-check settings in the GitHub repo — branch protection is a GitHub setting, not repository code: the owner adds it after merge, with the required check being the `checks` job
- Release workflow changes, npm publish, tagging
- Component tests or new test tooling

## Notes

- Today the only automated test run is `.github/workflows/release.yml` on `v*` tags (`npm ci` → `npm test`); `lint` and `build` run only when a developer runs them. This milestone makes all three run on every push to `main` and every pull request.
- `.github/workflows/ci.yml` is copied from the kit (`milestone-ci/`) and is the proven shape — verify it against this checklist, don't invent a different workflow. Workflow `name: CI`; job `checks`; triggers `push: branches: [main]` + `pull_request`; `permissions: contents: read`; `concurrency` group per workflow + ref with `cancel-in-progress: true`; `actions/checkout@v5`, `actions/setup-node@v5` with `node-version: 24` and `cache: npm`; steps `npm ci` → `npm run lint` → `npm run test` → `npm run build`.
- `npm run build` must never touch the database (ADR 0001) — `src/app/page.tsx` already calls `connection()` and lazily imports `@/lib/prisma` so the build does not need `DATABASE_URL` or any secret. Verify this holds in CI; do not add secrets to make it pass.
- `npm run lint` is `eslint` (no arguments) — confirm the repo lint passes with no generated client committed; `package.json` must not change.
- Keep the workflow single-job and minimal: one `checks` job on `runs-on: ubuntu-latest` with install → lint → test → build. Split into parallel jobs only if run time demands it (not needed for this small suite) — and note that splitting would change the check names branch protection requires.
- `npm run test` runs Vitest unit tests only (`src/{actions,lib}/**/*.test.ts`, `src/app/**/route.test.ts`); Prisma is mocked in the tests, so no database is needed.
- Vitest is unit tests only per `context/ai-interaction.md` — this milestone adds no tests; it only runs the existing ones.
- Branch protection is a GitHub setting — the owner adds it after merge, with the required check being the `checks` job (the job name, not the workflow name `CI`).
