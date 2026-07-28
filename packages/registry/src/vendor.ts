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

/**
 * Imports a vendored file is allowed to make.
 *
 * Anything else would resolve in this monorepo and break in a user's project —
 * the exact failure that is invisible until someone runs `init` for real.
 */
const ALLOWED_BARE_IMPORTS = new Set(["react", "react/jsx-runtime", "motion/react"]);

const IMPORT_SOURCE_PATTERN = /(?:from|import)\s*["']([^"']+)["']/g;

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

/** Reject any import a user's project could not resolve. */
function assertPortable(relativePath: string, source: string): void {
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

      // Normalised so a Windows checkout and a Linux checkout produce byte
      // identical registry output, and the hashes agree across machines.
      const normalised = body.replace(/\r\n/g, "\n");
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
