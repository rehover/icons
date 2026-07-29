import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Fail the build on byte-order marks in source files.
 *
 * This check exists because the mistake was made twice in this repository, by
 * the same mechanism: PowerShell's `Set-Content -Encoding utf8` writes UTF-8
 * *with* a BOM, so any file edited by a shell one-liner on Windows silently
 * acquires one.
 *
 * The consequences are not cosmetic. A BOM in `package.json` makes Turbopack's
 * JSON parser reject the package outright. A BOM in a runtime source file gets
 * copied into every user's vendored runtime, landing mid-file after the
 * provenance header where it is an invalid character in a file they never
 * touched. Both failures point nowhere near their cause.
 *
 * Cheap to run, and it turns a class of invisible corruption into a build
 * failure that names the file.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CHECKED_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".css",
  ".yaml",
  ".yml",
]);

const SKIPPED_DIRS = new Set([
  "node_modules",
  "dist",
  ".next",
  ".turbo",
  ".git",
  "playwright-report",
  "test-results",
]);

/** Generated output is verified by its own pipeline, not by hand-editing. */
const SKIPPED_PATHS = [
  path.join("packages", "registry", "generated"),
  path.join("packages", "cli", "registry"),
];

const offenders = [];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const relative = path.relative(ROOT, full);

    if (SKIPPED_PATHS.some((skip) => relative.startsWith(skip))) continue;

    if (entry.isDirectory()) {
      if (SKIPPED_DIRS.has(entry.name)) continue;
      await walk(full);
      continue;
    }

    if (!CHECKED_EXTENSIONS.has(path.extname(entry.name))) continue;

    const buffer = await readFile(full);
    if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
      offenders.push(relative.replace(/\\/g, "/"));
    }
  }
}

await walk(ROOT);

if (offenders.length > 0) {
  console.error(`\n  ${offenders.length} file(s) start with a byte-order mark:\n`);
  for (const file of offenders) console.error(`    ${file}`);
  console.error(
    "\n  Re-save them as UTF-8 without BOM. On PowerShell, prefer\n" +
      "  [System.IO.File]::WriteAllText(path, text) over Set-Content -Encoding utf8.\n",
  );
  process.exit(1);
}

console.log(`  No byte-order marks found.`);
