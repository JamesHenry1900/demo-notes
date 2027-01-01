// Prepares the dedicated `<db>_e2e` Neon database for the Playwright e2e suite:
//   1. derive the `_e2e` URLs from DIRECT_URL ?? DATABASE_URL (local `.env` included)
//   2. refuse to continue unless every URL names a database ending in `_e2e`
//   3. CREATE DATABASE "<name>_e2e" over the Neon HTTP driver only when missing
//   4. `prisma migrate deploy` against the `_e2e` database
//   5. clear the tables listed in E2E_TRUNCATE_TABLES for a clean slate
// Idempotent: a second run reuses the database, applies nothing new, truncates again.
// Never drops a database, never runs `prisma db push`, never writes to a
// database whose name does not end in `_e2e`. Against the base database the
// script only checks pg_database and, when the `_e2e` database is missing,
// issues CREATE DATABASE for the `_e2e` name.
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { neon } from "@neondatabase/serverless";
import {
  assertE2eDatabaseUrl,
  isE2eDatabaseName,
  redactDatabaseUrl,
  resolveE2eDatabaseUrls,
} from "../src/lib/e2e-db.ts";

// ─── EDIT for your project ────────────────────────────────────────────────
// Tables cleared before each e2e run. Delete child tables before parents
// (foreign keys). Each name is interpolated into a quoted identifier —
// use the exact Prisma/Postgres table name (e.g. "Bookmark", "Item").
const E2E_TRUNCATE_TABLES = ["Note"];
// ──────────────────────────────────────────────────────────────────────────

function fail(message) {
  console.error(`e2e-db: ${message}`);
  process.exit(1);
}

async function main() {
  let urls;
  try {
    urls = resolveE2eDatabaseUrls({
      directUrl: process.env.DIRECT_URL,
      databaseUrl: process.env.DATABASE_URL,
    });
  } catch (error) {
    fail(
      `${error instanceof Error ? error.message : String(error)}. ` +
        "Set DIRECT_URL (or DATABASE_URL) to the Neon dev branch connection string.",
    );
  }

  assertE2eDatabaseUrl(urls.directUrl);
  assertE2eDatabaseUrl(urls.databaseUrl);

  const e2eName = new URL(urls.directUrl).pathname.replace(/^\//, "");
  if (!isE2eDatabaseName(e2eName)) {
    fail(`derived database "${e2eName}" does not end in "_e2e" — refusing to continue`);
  }

  const baseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  console.log(
    `e2e-db: preparing "${e2eName}" (${redactDatabaseUrl(urls.directUrl)})`,
  );

  // Existence check and CREATE DATABASE run over the HTTP driver against the
  // base database, because the `_e2e` database may not exist yet.
  const adminSql = neon(baseUrl);
  const existing = await adminSql.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [e2eName],
  );
  if (existing.length === 0) {
    console.log(`e2e-db: creating database "${e2eName}"`);
    await adminSql.query(`CREATE DATABASE "${e2eName}"`);
  } else {
    console.log(`e2e-db: database "${e2eName}" already exists — reusing it`);
  }

  console.log(`e2e-db: running prisma migrate deploy against "${e2eName}"`);
  const migrate = spawnSync("npx", ["prisma", "migrate", "deploy"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      DIRECT_URL: urls.directUrl,
      DATABASE_URL: urls.databaseUrl,
    },
  });
  if (migrate.error) throw migrate.error;
  if (migrate.status !== 0) {
    fail(`prisma migrate deploy exited with status ${migrate.status ?? "unknown"}`);
  }

  const tables = E2E_TRUNCATE_TABLES.filter(Boolean);
  console.log(
    `e2e-db: clearing ${tables.length ? tables.join(", ") : "(no tables)"} in "${e2eName}"`,
  );
  const e2eSql = neon(urls.directUrl);
  for (const table of tables) {
    await e2eSql.query(`DELETE FROM "${table}"`);
  }

  console.log(`e2e-db: "${e2eName}" is ready`);
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});