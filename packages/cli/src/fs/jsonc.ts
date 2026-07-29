/**
 * Parsing tsconfig-style JSON.
 *
 * `tsconfig.json` is JSONC: it permits `//` and block comments and trailing
 * commas, none of which `JSON.parse` accepts. Stripping those with a regex is
 * the obvious approach and it is wrong, in a way that is very hard to spot.
 *
 * A path alias contains a slash-star sequence, and a recursive include glob
 * contains a star-slash one. A naive block-comment pattern treats the first as
 * an opening delimiter, scans forward, finds the second, and deletes everything
 * between them — which is the entire `compilerOptions` block of a completely
 * ordinary Next.js config. The result still parses, contains no `paths`, and
 * alias detection silently returns null. Nothing errors; the project just
 * quietly gets relative imports it did not ask for.
 *
 * So comments are removed with a scanner that knows when it is inside a string.
 */

/** Remove comments and trailing commas from JSONC, respecting string literals. */
export function stripJsonComments(source: string): string {
  let result = "";
  let index = 0;

  let inString = false;
  let inLineComment = false;
  let inBlockComment = false;

  while (index < source.length) {
    const char = source[index] ?? "";
    const next = source[index + 1] ?? "";

    if (inLineComment) {
      if (char === "\n") {
        inLineComment = false;
        result += char;
      }
      index += 1;
      continue;
    }

    if (inBlockComment) {
      if (char === "*" && next === "/") {
        inBlockComment = false;
        index += 2;
        continue;
      }
      // Newlines are preserved so error positions stay roughly honest.
      if (char === "\n") result += char;
      index += 1;
      continue;
    }

    if (inString) {
      // A backslash escapes the next character, including a closing quote.
      if (char === "\\") {
        result += char + next;
        index += 2;
        continue;
      }
      if (char === '"') inString = false;
      result += char;
      index += 1;
      continue;
    }

    if (char === '"') {
      inString = true;
      result += char;
      index += 1;
      continue;
    }

    if (char === "/" && next === "/") {
      inLineComment = true;
      index += 2;
      continue;
    }

    if (char === "/" && next === "*") {
      inBlockComment = true;
      index += 2;
      continue;
    }

    result += char;
    index += 1;
  }

  // Trailing commas, now that nothing inside a string can be mistaken for one.
  return result.replace(/,(\s*[}\]])/g, "$1");
}

/** Parse JSONC, returning `null` rather than throwing on malformed input. */
export function parseJsonc<T>(source: string): T | null {
  try {
    return JSON.parse(stripJsonComments(source)) as T;
  } catch {
    return null;
  }
}
