/**
 * Provenance headers on emitted files.
 *
 * Every file the CLI writes into a user's project starts with a machine
 * readable comment recording what produced it and the hash of the content as
 * emitted. That single line is what makes the vendoring model safe: `update`
 * can rehash a file on disk and know, with certainty, whether the user has
 * edited it. Untouched files are replaced silently; edited files trigger a diff
 * and a prompt instead of destroying someone's work.
 *
 * This lives in `@rehover/schema` rather than the CLI because the format is a
 * contract between the writer (`add`) and the readers (`update`, `doctor`).
 */

const MARKER = "@rehover";

/** Data encoded in a provenance header. */
export interface Provenance {
  /** Icon slug, or `runtime` for vendored runtime files. */
  id: string;
  /** Registry version the file was emitted from. */
  version: string;
  /** sha256 of the emitted content, excluding the header line itself. */
  hash: string;
}

const HEADER_PATTERN = new RegExp(
  `^//\\s*${MARKER}\\s+(\\S+)\\s+v(\\S+)\\s+([0-9a-f]{64})\\s*$`,
);

/**
 * Render a header line.
 *
 * Kept to one line, and to a comment syntax valid in both `.ts` and `.tsx`, so
 * it survives Prettier and does not disturb the file's readability. Users are
 * meant to read these files.
 */
export function formatProvenance({ id, version, hash }: Provenance): string {
  return `// ${MARKER} ${id} v${version} ${hash}`;
}

/**
 * Read a header from file contents.
 *
 * Returns `null` when the first line is not a provenance header, which is how
 * `doctor` detects files a user has created or replaced wholesale.
 */
export function parseProvenance(source: string): Provenance | null {
  const firstLine = source.split("\n", 1)[0];
  if (firstLine === undefined) return null;

  const match = HEADER_PATTERN.exec(firstLine.trimEnd());
  if (match === null) return null;

  const [, id, version, hash] = match;
  if (id === undefined || version === undefined || hash === undefined) return null;

  return { id, version, hash };
}

/**
 * Strip the provenance header, returning the content the hash covers.
 *
 * The header cannot cover itself, so hashing always runs over the body only.
 */
export function stripProvenance(source: string): string {
  return parseProvenance(source) === null
    ? source
    : source.slice(source.indexOf("\n") + 1);
}
