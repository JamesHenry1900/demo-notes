/**
 * Pure helpers for the dedicated e2e database. The `_e2e` suffix is the whole
 * safety story: every URL the e2e tooling (setup script, Playwright config, the
 * app server it drives) uses must point at a database whose name ends in
 * `_e2e`, so the production `neondb` can never be truncated, migrated or
 * written by e2e runs.
 *
 * No `server-only` here — `scripts/e2e-db.mjs` imports this file directly and
 * Node 24 strips its types natively. Keep it free of enums, namespaces and
 * decorators, and always import it with the explicit `.ts` extension.
 */

export const E2E_DB_SUFFIX = "_e2e";

/** Postgres database identifiers are limited to 63 bytes. */
const MAX_IDENTIFIER_LENGTH = 63;

const DATABASE_NAME_PATTERN = /^[a-z0-9_]+$/;

type DatabaseUrlEnv = {
  directUrl?: string;
  databaseUrl?: string;
};

/**
 * Database name of a Postgres connection string, or `null` when the URL is
 * missing, unparseable, or names no database.
 */
function databaseNameOf(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
      return null;
    }
    const name = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
    return name.length > 0 ? name : null;
  } catch {
    return null;
  }
}

function requireDatabaseName(url: string, role: string): string {
  const name = databaseNameOf(url);
  if (!name) {
    throw new Error(`${role} is not a valid Postgres connection string with a database name`);
  }
  if (!DATABASE_NAME_PATTERN.test(name) || name.length > MAX_IDENTIFIER_LENGTH) {
    throw new Error(
      `Database name "${name}" must be ${MAX_IDENTIFIER_LENGTH} characters or fewer of [a-z0-9_]`,
    );
  }
  return name;
}

/** `neondb` → `neondb_e2e`. Rejects a base name that already ends `_e2e`. */
export function e2eDatabaseName(baseName: string): string {
  const name = baseName.trim();
  if (name.length === 0) {
    throw new Error("Base database name is required");
  }
  if (!DATABASE_NAME_PATTERN.test(name) || name.length > MAX_IDENTIFIER_LENGTH) {
    throw new Error(
      `Database name "${name}" must be ${MAX_IDENTIFIER_LENGTH} characters or fewer of [a-z0-9_]`,
    );
  }
  if (name.endsWith(E2E_DB_SUFFIX)) {
    throw new Error(
      `Database name "${name}" already ends in "${E2E_DB_SUFFIX}" — pass the base name instead`,
    );
  }
  const derived = `${name}${E2E_DB_SUFFIX}`;
  if (derived.length > MAX_IDENTIFIER_LENGTH) {
    throw new Error(
      `Derived database name "${derived}" exceeds ${MAX_IDENTIFIER_LENGTH} characters`,
    );
  }
  return derived;
}

export function isE2eDatabaseName(name: string): boolean {
  const trimmed = name.trim();
  return (
    trimmed.endsWith(E2E_DB_SUFFIX) &&
    trimmed.length > E2E_DB_SUFFIX.length &&
    DATABASE_NAME_PATTERN.test(trimmed)
  );
}

/**
 * Point a connection string at `<database>_e2e`. Only the database name in the
 * path changes — host, port, credentials and query params (`sslmode`,
 * `channel_binding`, …) are preserved.
 */
export function deriveE2eDatabaseUrl(baseUrl: string): string {
  const baseName = requireDatabaseName(baseUrl, "Base database URL");
  const e2eName = e2eDatabaseName(baseName);
  const url = new URL(baseUrl);
  url.pathname = `/${e2eName}`;
  return url.toString();
}

/**
 * Both e2e URLs, preferring `DIRECT_URL` for the base and falling back to
 * whichever of `DIRECT_URL` / `DATABASE_URL` is set. The direct URL keeps its
 * (unpooled) host; the app's pooled URL is derived from `DATABASE_URL` when
 * present, otherwise from the same base.
 */
export function resolveE2eDatabaseUrls(env: DatabaseUrlEnv): {
  directUrl: string;
  databaseUrl: string;
} {
  const base = env.directUrl || env.databaseUrl;
  if (!base) {
    throw new Error(
      "No database URL found — set DIRECT_URL or DATABASE_URL to the dev branch connection string",
    );
  }
  const directUrl = deriveE2eDatabaseUrl(base);
  const databaseUrl = env.databaseUrl
    ? deriveE2eDatabaseUrl(env.databaseUrl)
    : directUrl;
  return { directUrl, databaseUrl };
}

/** Guard: throws unless the URL points at a database whose name ends `_e2e`. */
export function assertE2eDatabaseUrl(url: string): void {
  const name = databaseNameOf(url);
  if (!name) {
    throw new Error("Database URL is not a valid Postgres connection string with a database name");
  }
  if (!isE2eDatabaseName(name)) {
    throw new Error(
      `Refusing to use database "${name}" — e2e tooling only touches databases ending in "${E2E_DB_SUFFIX}"`,
    );
  }
}

/** Connection string safe to log: credentials replaced, everything else kept. */
export function redactDatabaseUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "[unparseable database URL]";
  }
  if (parsed.username || parsed.password) {
    parsed.username = "***";
    parsed.password = "";
  }
  return parsed.toString();
}
