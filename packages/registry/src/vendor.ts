import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { RUNTIME_VERSION } from "@rehover/runtime/compiler";
import { type RegistryFile, formatProvenance } from "@rehover/schema";
import { RUNTIME_SRC_DIR } from "./locations.js";

/**
 * Packaging the runtime for vendoring.
 *
 * `rehover init` copies these files into the user's project, where they belong
 * to the user outright. That is only honest if the copied tree has no hidden
 * dependencies — which is why the runtime owns its own types and imports
 * nothing but React and Motion. This module enforces that invariant rather than
 * trusting it: an import that would not resolve in a user's project fails the
 * build here.
 */

/** Not shipped: tests are ours, not the user's. */
const EXCLUDED = /\.test\.tsx?$/;

/** Escaped rather than written literally, so no editor can eat it. */
const BOM = "﻿";

/**
 * Imports a vendored file is allowed to make.
 *
 * Anything else would resolve in this monorepo and break in a user's project —
 * the exact failure that is invisible until someone runs `init` for real.
 */
const ALLOWED_BARE_IMPORTS = new Set(["react", "react/jsx-runtime", "motion/react"]);

const IMPORT_SOURCE_PATTERN = /(?:from|import)\s*["']([^"']+)["']/g;

/** Relative specifiers carrying an explicit `.js` extension. */
const RELATIVE_JS_IMPORT = /(from\s*|import\s*)(["'])(\.[^"']*)\.js\2/g;

/**
 * Drop `.js` from relative imports.
 *
 * The runtime's own sources use ESM-style specifiers — `./compiler.js` pointing
 * at `compiler.ts` — which is correct here because tsup resolves them.
 *
 * A user's bundler does not. Turbopack, Vite, and webpack all look for a file
 * literally named `compiler.js`, find nothing, and fail the build. TypeScript
 * is the outlier: with bundler resolution it silently maps `.js` to `.ts`,
 * which is why a `tsc --noEmit` over a vendored runtime passes while the app it
 * lives in refuses to build. Extensionless is what every bundler and TypeScript
 * agree on.
 */
function toBundlerSpecifiers(source: string): string {
  return source.replace(RELATIVE_JS_IMPORT, (_match, keyword: string, quote: string, target: string) => {
    return `${keyword}${quote}${target}${quote}`;
  });
}

/** Walk a directory tree, returning paths relative to its root. */
async function walk(root: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(path.join(root, prefix), { withFileTypes: true });

  const nested = await Promise.all(
    entries.map(async (entry) => {
      const relative = prefix === "" ? entry.name : `${prefix}/${entry.name}`;

      if (entry.isDirectory()) return walk(root, relative);
      if (EXCLUDED.test(entry.name)) return [];
      if (!/\.tsx?$/.test(entry.name)) return [];

      return [relative];
    }),
  );

  return nested.flat().sort();
}

/** Reject anything that would land in a user's project as invalid source. */
function assertPortable(relativePath: string, source: string): void {
  // A BOM anywhere but the very start is an invalid character in a TS file.
  // Position 0 is handled by the caller; this catches the rest.
  const strayBom = source.indexOf(BOM, 1);
  if (strayBom !== -1) {
    throw new Error(
      `runtime/${relativePath} contains a byte-order mark at offset ${strayBom}, which is not valid mid-file.`,
    );
  }

  for (const match of source.matchAll(IMPORT_SOURCE_PATTERN)) {
    const specifier = match[1];
    if (specifier === undefined) continue;

    if (specifier.startsWith(".")) continue;
    if (ALLOWED_BARE_IMPORTS.has(specifier)) continue;

    throw new Error(
      `runtime/${relativePath} imports "${specifier}". A vendored runtime may only import ${[
        ...ALLOWED_BARE_IMPORTS,
      ].join(", ")} — anything else would not resolve in a user's project.`,
    );
  }
}

/**
 * Collect the runtime source as installable files.
 *
 * Source is copied verbatim rather than bundled. The user is meant to read and
 * edit this code, and a bundle is neither readable nor editable — vendoring a
 * minified blob would give them the liability of owning it without any of the
 * benefit.
 */
export async function collectRuntimeFiles(): Promise<RegistryFile[]> {
  const relativePaths = await walk(RUNTIME_SRC_DIR);

  return Promise.all(
    relativePaths.map(async (relativePath): Promise<RegistryFile> => {
      const body = await readFile(path.join(RUNTIME_SRC_DIR, relativePath), "utf8");

      assertPortable(relativePath, body);

      /*
       * Normalised so a Windows checkout and a Linux checkout produce byte
       * identical registry output, and the hashes agree across machines.
       *
       * The BOM strip is not hypothetical. `readFile(…, "utf8")` keeps a
       * leading U+FEFF in the returned string, and since a provenance header is
       * prepended afterwards, that BOM ends up *in the middle* of the emitted
       * file — an invalid character in the user's source tree, arriving from a
       * file they never touched. Any editor or script that saves as "UTF-8 with
       * BOM" reintroduces this upstream, so it is defended against here rather
       * than assumed away.
       */
      const normalised = toBundlerSpecifiers(
        (body.startsWith(BOM) ? body.slice(BOM.length) : body).replace(/\r\n/g, "\n"),
      );
      const hash = createHash("sha256").update(normalised).digest("hex");

      return {
        path: relativePath,
        content: `${formatProvenance({
          id: `runtime/${relativePath}`,
          version: RUNTIME_VERSION,
          hash,
        })}\n${normalised}`,
        hash,
        target: "runtime",
      };
    }),
  );
}
