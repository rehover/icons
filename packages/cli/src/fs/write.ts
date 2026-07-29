import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseProvenance, stripProvenance } from "@rehover/schema";

/**
 * Writing files into someone else's project.
 *
 * This is where the vendoring model earns its keep. Every file Rehover writes
 * carries a provenance header with the hash of its contents as emitted, so
 * before touching anything we can answer the only question that matters: has
 * the user changed this?
 *
 * The rule is simple and never bends — Rehover overwrites files it wrote and
 * nobody has touched since, and refuses to overwrite anything else without
 * being told to explicitly. A tool that copies source into your repository has
 * exactly one unforgivable failure mode, and it is destroying work.
 */

export type WriteOutcome =
  /** No file was there. Written. */
  | "created"
  /** Ours, untouched, and out of date. Replaced. */
  | "updated"
  /** Ours, untouched, and already current. Left alone. */
  | "unchanged"
  /** Ours, but the user has edited it. Left alone unless forced. */
  | "modified"
  /** Not ours — no provenance header. Left alone unless forced. */
  | "foreign";

export interface WriteResult {
  readonly outcome: WriteOutcome;
  /** Absolute path considered. */
  readonly file: string;
}

/** Hash the part of a file its provenance header covers. */
function hashBody(source: string): string {
  return createHash("sha256").update(stripProvenance(source)).digest("hex");
}

async function readIfExists(file: string): Promise<string | null> {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/**
 * Decide what to do with a target path, then do it.
 *
 * @param force Overwrite even a file the user has edited. Never the default.
 */
export async function writeManagedFile(
  file: string,
  content: string,
  { force = false }: { force?: boolean } = {},
): Promise<WriteResult> {
  const existing = await readIfExists(file);

  const commit = async (outcome: WriteOutcome): Promise<WriteResult> => {
    await mkdir(path.dirname(file), { recursive: true });
    // Written with normalised newlines so the hash we recorded is the hash the
    // file has on disk, regardless of platform or git autocrlf settings.
    await writeFile(file, content.replace(/\r\n/g, "\n"), "utf8");
    return { outcome, file };
  };

  if (existing === null) return commit("created");

  const previous = parseProvenance(existing);

  // No header: the user created this, or replaced ours wholesale. Either way it
  // is theirs.
  if (previous === null) {
    return force ? commit("foreign") : { outcome: "foreign", file };
  }

  // Header present but the body no longer hashes to it — edited since we wrote
  // it. This is the case the whole scheme exists to detect.
  if (hashBody(existing) !== previous.hash) {
    return force ? commit("modified") : { outcome: "modified", file };
  }

  const incoming = parseProvenance(content);

  // Both the hash *and* the version have to match to call this unchanged.
  //
  // Comparing hashes alone looks sufficient — identical content, why rewrite? —
  // but it strands a file whose body happens not to have changed between two
  // registry versions. `doctor` reads the version from the header and reports an
  // update available; `update` compares hashes, decides there is nothing to do,
  // and the pending update never clears. The header is a claim about which
  // release a file came from, so it has to be kept true.
  if (
    incoming !== null &&
    incoming.hash === previous.hash &&
    incoming.version === previous.version
  ) {
    return { outcome: "unchanged", file };
  }

  return commit("updated");
}
