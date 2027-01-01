import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { assertE2eDatabaseUrl, resolveE2eDatabaseUrls } from "./src/lib/e2e-db";

// Derive the `_e2e` URLs from the local `.env` (or real env vars in CI) and
// refuse to start unless the app server can only receive a `_e2e` connection
// string — the production `neondb` is untouchable from e2e.
const urls = resolveE2eDatabaseUrls({
  directUrl: process.env.DIRECT_URL,
  databaseUrl: process.env.DATABASE_URL,
});
assertE2eDatabaseUrl(urls.directUrl);
assertE2eDatabaseUrl(urls.databaseUrl);

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure" },
  webServer: {
    // Serves the production build made by `npm run test:e2e` — `next dev`
    // would collide with the developer's own dev server on :3000 (Next 16
    // locks `.next` to one dev server per directory).
    command: "npm run start -- --port 3100",
    url: "http://localhost:3100",
    // Never reuse a stray listener: it could be wired to a different database.
    reuseExistingServer: false,
    timeout: 120_000,
    env: { DATABASE_URL: urls.databaseUrl },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
