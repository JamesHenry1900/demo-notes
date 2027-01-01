# Changelog

All notable changes to Demo Notes are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2027-01-01

### Added

- Save a note with a title and body and see it at the top of the newest-first list, persisted in Postgres across refreshes
- Delete a note immediately, with a 5-second Undo that restores it in its original place (same id, title, body and timestamp)
- Input validation for notes: trimmed, required title (max 100 characters) and body (max 2,000 characters), enforced in the form and server-side
- Playwright end-to-end test on the money path (`npm run test:e2e`) against a dedicated `<db>_e2e` Neon database, with a guard so production data is never touched
- CI workflow on every push to `main` and pull request: lint, unit tests and build (`checks`), plus an `e2e` job running the Playwright suite against the `_e2e` database
- Prisma 7 with the Neon adapter, the `Note` model and initial migration; Vitest 4 wired for unit tests

[Unreleased]: https://github.com/JamesHenry1900/demo-notes/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/JamesHenry1900/demo-notes/releases/tag/v1.0.0
