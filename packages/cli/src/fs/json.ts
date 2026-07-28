import { readFile } from "node:fs/promises";

/**
 * Reading JSON from someone else's project.
 *
 * `JSON.parse` throws on a leading byte-order mark, and BOM-prefixed
 * `package.json` and `tsconfig.json` files are common in the wild — anything
 * touched by a Windows editor or written by a PowerShell script is a candidate.
 *
 * This is worth a dedicated module because the failure is silent and awful: the
 * CLI reads a config, the parse throws, a `catch` treats it as "file absent",
 * and the user is told Motion is not installed while it sits in the very
 * dependencies block that failed to parse. Every JSON read goes through here.
 */

/** Remove a leading BOM if present. */
export function stripBom(source: string): string {
  return source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
}

/** Parse JSON text, tolerating a BOM. */
export function parseJson<T>(source: string): T {
  return JSON.parse(stripBom(source)) as T;
}

/** Read and parse a JSON file. Returns `null` when it does not exist. */
export async function readJsonFile<T>(file: string): Promise<T | null> {
  let raw: string;

  try {
    raw = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }

  return parseJson<T>(raw);
}
