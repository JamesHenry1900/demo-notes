// Runs `prisma migrate deploy` during the Vercel production build only.
// Preview builds skip migrations so they never mutate the shared database.
// Connection precedence (DIRECT_URL ?? DATABASE_URL) comes from prisma7.config.ts.
import { spawnSync } from "node:child_process";

const vercelEnv = process.env.VERCEL_ENV;

if (vercelEnv !== "production") {
  console.log(`VERCEL_ENV=${vercelEnv ?? "(unset)"} — skipping migrate deploy`);
  process.exit(0);
}

console.log("VERCEL_ENV=production — running prisma migrate deploy");

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
