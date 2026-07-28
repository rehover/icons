import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

/**
 * Put `"use client"` back on the client bundle.
 *
 * Bundlers strip module-level directives, and tsup's `banner` option does not
 * survive its ESM pipeline. Rather than depend on bundler internals that change
 * between minor versions, the directive is reapplied here as an explicit,
 * verifiable step.
 *
 * This matters more than it looks: without the directive, importing an icon
 * into a Server Component fails with an error about hooks that points nowhere
 * near the real cause.
 *
 * Only `dist/index.js` gets it. `dist/compiler.js` is imported by Node scripts
 * and must stay a server-safe module.
 */

const DIRECTIVE = '"use client";';

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const target = path.join(distDir, "index.js");

const source = await readFile(target, "utf8");

if (source.startsWith(DIRECTIVE)) {
  process.exit(0);
}

await writeFile(target, `${DIRECTIVE}\n${source}`, "utf8");
console.log(`prepended "use client" to ${path.relative(process.cwd(), target)}`);
