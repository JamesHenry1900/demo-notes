#!/usr/bin/env node
// Prints the CHANGELOG.md section for one version, for `gh release create --notes-file`.
// Usage: node .github/scripts/release-notes.mjs <x.y.z>
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const version = process.argv[2];
if (!version) {
  console.error("usage: release-notes.mjs <x.y.z>");
  process.exit(1);
}

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const changelog = readFileSync(resolve(repoRoot, "CHANGELOG.md"), "utf8");
const lines = changelog.split(/\r?\n/);

const heading = new RegExp(`^## \\[${version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\]`);
const start = lines.findIndex((line) => heading.test(line));
if (start === -1) {
  console.error(`No "## [${version}]" section found in CHANGELOG.md`);
  process.exit(1);
}

const section = [];
for (const line of lines.slice(start + 1)) {
  if (/^## \[/.test(line)) break;
  if (/^\[[^\]]+\]:/.test(line)) continue;
  section.push(line);
}

const notes = section.join("\n").trim();
if (!notes) {
  console.error(`The "## [${version}]" section in CHANGELOG.md is empty`);
  process.exit(1);
}

process.stdout.write(`${notes}\n`);
