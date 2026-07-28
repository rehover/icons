import { createHash } from "node:crypto";
import { formatProvenance, parseProvenance, stripProvenance } from "@rehover/schema";

/**
 * Pointing an emitted icon at the runtime this project actually uses.
 *
 * The registry stores every icon with one canonical import specifier. Projects
 * vary — a different alias, no alias at all, the runtime installed from npm
 * instead of vendored — so the specifier is rewritten at install time.
 *
 * The header has to be rewritten with it. The provenance hash is the sole
 * mechanism protecting a user's edits from being overwritten, and a hash that
 * described the registry's copy rather than the file actually on disk would
 * make every freshly installed icon look modified the moment `update` ran.
 */

export interface RetargetOptions {
  /** The specifier baked into the registry. */
  readonly from: string;
  /** The specifier this project wants. */
  readonly to: string;
  /** Provenance id to stamp, normally the icon slug. */
  readonly id: string;
  readonly version: string;
}

export interface RetargetResult {
  readonly content: string;
  readonly hash: string;
}

/**
 * Rewrite the runtime import and re-stamp the provenance header.
 *
 * A no-op rewrite still recomputes the hash, so there is exactly one code path
 * and no chance of the two diverging.
 */
export function retargetIcon(
  source: string,
  { from, to, id, version }: RetargetOptions,
): RetargetResult {
  const body = stripProvenance(source);

  // Matched with the quotes included so a bare occurrence of the path inside a
  // comment or string is left alone.
  const rewritten =
    from === to
      ? body
      : body.replace(
          new RegExp(`(["'])${escapeRegExp(from)}\\1`, "g"),
          (_match, quote: string) => `${quote}${to}${quote}`,
        );

  const hash = createHash("sha256").update(rewritten).digest("hex");

  return {
    content: `${formatProvenance({ id, version, hash })}\n${rewritten}`,
    hash,
  };
}

/** Verify a file's body still matches the hash in its own header. */
export function isUnmodified(source: string): boolean {
  const provenance = parseProvenance(source);
  if (provenance === null) return false;

  return createHash("sha256").update(stripProvenance(source)).digest("hex") === provenance.hash;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
