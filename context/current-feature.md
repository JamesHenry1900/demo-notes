# Tooling: Prisma + Vitest setup

## Status

Not Started

## Goals

- Prisma + `Note` model with an initial migration (dev DB) and a working `prisma migrate status`
- Vitest wired to `npm run test` / `npm run test:watch` for server actions and utilities
- `npm run build` stays DB-free; production migrations remain in the Vercel build (ADR 0001)

## Notes

spec: context/features/tooling-setup.md

## History

<!-- Keep this updated. Newest first -->
