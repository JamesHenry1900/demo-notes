import { describe, expect, it } from "vitest";
import {
  E2E_DB_SUFFIX,
  assertE2eDatabaseUrl,
  deriveE2eDatabaseUrl,
  e2eDatabaseName,
  isE2eDatabaseName,
  redactDatabaseUrl,
  resolveE2eDatabaseUrls,
} from "@/lib/e2e-db";

const DIRECT_URL =
  "postgresql://neondb_owner:s3cr3t@ep-cool-123.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
const POOLED_URL =
  "postgresql://neondb_owner:s3cr3t@ep-cool-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

describe("e2eDatabaseName", () => {
  it("appends the _e2e suffix to a base name", () => {
    expect(E2E_DB_SUFFIX).toBe("_e2e");
    expect(e2eDatabaseName("neondb")).toBe("neondb_e2e");
    expect(e2eDatabaseName("dev_branch_db")).toBe("dev_branch_db_e2e");
    expect(e2eDatabaseName("  neondb  ")).toBe("neondb_e2e");
  });

  it("rejects a base name that already ends in _e2e — never _e2e_e2e", () => {
    expect(() => e2eDatabaseName("neondb_e2e")).toThrow(/already ends in "_e2e"/);
    expect(() => e2eDatabaseName("x_e2e")).toThrow();
    expect(e2eDatabaseName("x")).not.toContain("_e2e_e2e");
  });

  it.each(["", "   ", "neondb-e2e", "NeonDB", "neondb_e2e;drop", "neondb e2e", "1bad-name"])(
    "rejects invalid base name %j",
    (name) => {
      expect(() => e2eDatabaseName(name)).toThrow();
    },
  );

  it("rejects a name whose derived form exceeds the 63-byte identifier limit", () => {
    const long = "a".repeat(60); // derived name would be 64 chars
    expect(() => e2eDatabaseName(long)).toThrow(/63/);
    expect(() => e2eDatabaseName("a".repeat(59))).not.toThrow();
  });
});

describe("isE2eDatabaseName", () => {
  it("accepts names ending in _e2e", () => {
    expect(isE2eDatabaseName("neondb_e2e")).toBe(true);
    expect(isE2eDatabaseName("dev_branch_123_e2e")).toBe(true);
  });

  it("rejects bare names, the bare suffix and invalid identifiers", () => {
    expect(isE2eDatabaseName("neondb")).toBe(false);
    expect(isE2eDatabaseName("_e2e")).toBe(false);
    expect(isE2eDatabaseName("")).toBe(false);
    expect(isE2eDatabaseName("neondb-e2e")).toBe(false);
    expect(isE2eDatabaseName("neondb_E2E")).toBe(false);
    expect(isE2eDatabaseName("neondb_e2e; DROP TABLE")).toBe(false);
  });
});

describe("deriveE2eDatabaseUrl", () => {
  it("replaces only the database name on a direct (unpooled) host", () => {
    const derived = deriveE2eDatabaseUrl(DIRECT_URL);
    expect(derived).toBe(
      "postgresql://neondb_owner:s3cr3t@ep-cool-123.us-east-2.aws.neon.tech/neondb_e2e?sslmode=require&channel_binding=require",
    );
  });

  it("replaces only the database name on a pooled host", () => {
    const derived = deriveE2eDatabaseUrl(POOLED_URL);
    expect(derived).toBe(
      "postgresql://neondb_owner:s3cr3t@ep-cool-123-pooler.us-east-2.aws.neon.tech/neondb_e2e?sslmode=require&channel_binding=require",
    );
  });

  it("preserves query params, port, credentials and any other path detail", () => {
    const url =
      "postgresql://user:p%40ss@db.example.com:5432/appdb?sslmode=verify-full&channel_binding=require&options=endpoint%3Dep-1";
    const derived = new URL(deriveE2eDatabaseUrl(url));
    expect(derived.hostname).toBe("db.example.com");
    expect(derived.port).toBe("5432");
    expect(derived.username).toBe("user");
    expect(derived.password).toBe("p%40ss");
    expect(derived.pathname).toBe("/appdb_e2e");
    expect(derived.search).toBe(
      "?sslmode=verify-full&channel_binding=require&options=endpoint%3Dep-1",
    );
  });

  it("rejects a base URL whose database already ends in _e2e (no _e2e_e2e)", () => {
    expect(() => deriveE2eDatabaseUrl(DIRECT_URL.replace("/neondb?", "/neondb_e2e?"))).toThrow(
      /already ends in "_e2e"/,
    );
  });

  it.each([
    ["empty", ""],
    ["garbage", "not a url"],
    ["no database name", "postgresql://user:pass@host/"],
    ["root path", "postgresql://user:pass@host"],
    ["invalid identifier", "postgresql://user:pass@host/neondb-e2e"],
    ["uppercase identifier", "postgresql://user:pass@host/NeonDB"],
    ["http url", "https://example.com/neondb"],
    ["mysql url", "mysql://user:pass@host/neondb"],
  ])("rejects an invalid base URL (%s)", (_label, url) => {
    expect(() => deriveE2eDatabaseUrl(url)).toThrow();
  });
});

describe("resolveE2eDatabaseUrls", () => {
  it("derives both URLs from whichever env vars are set, keeping each host", () => {
    expect(
      resolveE2eDatabaseUrls({ directUrl: DIRECT_URL, databaseUrl: POOLED_URL }),
    ).toEqual({
      directUrl: deriveE2eDatabaseUrl(DIRECT_URL),
      databaseUrl: deriveE2eDatabaseUrl(POOLED_URL),
    });
  });

  it("falls back to DIRECT_URL for both when DATABASE_URL is missing", () => {
    const direct = deriveE2eDatabaseUrl(DIRECT_URL);
    expect(resolveE2eDatabaseUrls({ directUrl: DIRECT_URL })).toEqual({
      directUrl: direct,
      databaseUrl: direct,
    });
  });

  it("falls back to DATABASE_URL for both when DIRECT_URL is missing", () => {
    const pooled = deriveE2eDatabaseUrl(POOLED_URL);
    expect(resolveE2eDatabaseUrls({ databaseUrl: POOLED_URL })).toEqual({
      directUrl: pooled,
      databaseUrl: pooled,
    });
  });

  it("throws when no database env is set", () => {
    expect(() => resolveE2eDatabaseUrls({})).toThrow(/DIRECT_URL or DATABASE_URL/);
    expect(() => resolveE2eDatabaseUrls({ directUrl: "", databaseUrl: "" })).toThrow(/DIRECT_URL or DATABASE_URL/);
  });

  it("propagates the invalid-name error from a bad env URL", () => {
    expect(() =>
      resolveE2eDatabaseUrls({ directUrl: DIRECT_URL.replace("/neondb?", "/neondb_e2e?") }),
    ).toThrow(/already ends in "_e2e"/);
  });
});

describe("assertE2eDatabaseUrl", () => {
  it("accepts a URL pointing at neondb_e2e", () => {
    expect(() => assertE2eDatabaseUrl(deriveE2eDatabaseUrl(DIRECT_URL))).not.toThrow();
    expect(() => assertE2eDatabaseUrl(deriveE2eDatabaseUrl(POOLED_URL))).not.toThrow();
  });

  it("rejects the production neondb URL", () => {
    expect(() => assertE2eDatabaseUrl(DIRECT_URL)).toThrow(/neondb/);
    expect(() => assertE2eDatabaseUrl(POOLED_URL)).toThrow(/neondb/);
  });

  it.each([
    ["empty", ""],
    ["garbage", "not a url"],
    ["no database name", "postgresql://user:pass@host/"],
    ["bare suffix", "postgresql://user:pass@host/_e2e"],
    ["wrong case", "postgresql://user:pass@host/neondb_E2E"],
    ["http url", "https://example.com/neondb_e2e"],
  ])("rejects an invalid or non-_e2e URL (%s)", (_label, url) => {
    expect(() => assertE2eDatabaseUrl(url)).toThrow();
  });
});

describe("redactDatabaseUrl", () => {
  it("strips credentials but keeps host, database and query params", () => {
    const redacted = redactDatabaseUrl(DIRECT_URL);
    expect(redacted).toBe(
      "postgresql://***@ep-cool-123.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
    );
    expect(redacted).not.toContain("s3cr3t");
    expect(redacted).not.toContain("neondb_owner");
  });

  it("leaves a URL without credentials readable", () => {
    expect(redactDatabaseUrl("postgresql://host/neondb_e2e?sslmode=require")).toBe(
      "postgresql://host/neondb_e2e?sslmode=require",
    );
  });

  it("returns a placeholder for an unparseable URL instead of throwing", () => {
    expect(redactDatabaseUrl("not a url")).toBe("[unparseable database URL]");
    expect(redactDatabaseUrl("")).toBe("[unparseable database URL]");
  });
});
