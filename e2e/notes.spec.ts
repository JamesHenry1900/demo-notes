import "dotenv/config";
import { expect, test } from "@playwright/test";
import { neon } from "@neondatabase/serverless";
import { assertE2eDatabaseUrl, resolveE2eDatabaseUrls } from "../src/lib/e2e-db";

// The test seeds an older row directly so newest-first ordering is observable;
// the guard keeps this connection on the `_e2e` database only.
const { databaseUrl } = resolveE2eDatabaseUrls({
  directUrl: process.env.DIRECT_URL,
  databaseUrl: process.env.DATABASE_URL,
});
assertE2eDatabaseUrl(databaseUrl);
const sql = neon(databaseUrl);

test("save a note, see it on top, reload, delete and undo", async ({ page }) => {
  const stamp = Date.now();
  const olderTitle = `Older note ${stamp}`;
  const newerTitle = `Newer note ${stamp}`;
  const newerBody = `Newer note body ${stamp}`;

  // Seeded an hour ago so the note created through the form must land above it.
  const olderId = `e2e-${stamp}`;
  await sql.query(
    'INSERT INTO "Note" ("id", "title", "body", "createdAt") VALUES ($1, $2, $3, now() - interval \'1 hour\')',
    [olderId, olderTitle, `Older note body ${stamp}`],
  );

  await page.goto("/");
  // Scope the note rows to <main> and match them by title.
  const rows = page.locator("main").getByRole("listitem");
  await expect(rows.filter({ hasText: olderTitle })).toBeVisible();

  // Save a note via the form.
  await page.getByLabel("Title").fill(newerTitle);
  await page.getByLabel("Body").fill(newerBody);
  await page.getByRole("button", { name: "Save note" }).click();

  // The new note is at the top of the newest-first list, above the older one.
  await expect(rows.filter({ hasText: newerTitle })).toBeVisible();
  await expect(rows.first()).toContainText(newerTitle);
  await expect(rows.nth(1)).toContainText(olderTitle);

  const createdAt = await rows.first().locator("time").getAttribute("datetime");

  // Reload keeps it in place.
  await page.reload();
  await expect(rows.first()).toContainText(newerTitle);
  await expect(rows.nth(1)).toContainText(olderTitle);

  // Delete it — the row goes and the inline Undo banner names the note. The
  // banner wraps the title in typographic quotes (`&ldquo;` / `&rdquo;`), so
  // match the quote + period punctuation loosely.
  await page.getByRole("button", { name: `Delete note: ${newerTitle}` }).click();
  await expect(rows.filter({ hasText: newerTitle })).toHaveCount(0);
  await expect(
    page.getByText(
      new RegExp(`Deleted .${newerTitle}.\\. Undo is available for 5 seconds`),
    ),
  ).toBeVisible();

  // Undo restores the note in its original place, with the same details.
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(rows.first()).toContainText(newerTitle);
  await expect(rows.first()).toContainText(newerBody);
  await expect(rows.nth(1)).toContainText(olderTitle);
  await expect(rows.first().locator("time")).toHaveAttribute(
    "datetime",
    createdAt ?? "",
  );
});
