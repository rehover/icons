// @rehover runtime/paths.ts v0.1.0 baffa1e595a4d07602711372d011f5c4628c31cb884ad89b2f531a070ef8b1d5
import { RehoverCompileError } from "./errors";
import type { PartShape, PathsIr } from "./types/index";

/** Part ids must be safe to use as an unquoted object key and a DOM id. */
const PART_ID_PATTERN = /^[a-z][a-zA-Z0-9]*$/;

/**
 * Declaring an icon's anatomy.
 *
 * `paths.ts` is geometry and nothing else — no animation, no metadata. The one
 * job it has beyond drawing is naming: every part gets an id, and those ids are
 * what the animation spec targets.
 */

/** A shape declaration, before it is folded into the paths IR. */
export interface PathInput {
  readonly kind: "path";
  readonly d: string;
  readonly filled: boolean;
}

/**
 * Declare one drawable path.
 *
 * @param d SVG path data on the 24x24 icon canvas.
 * @param options.filled Paint with `fill` instead of `stroke`. Outline icons —
 *   the entire current set — leave this alone.
 */
export function path(d: string, options: { filled?: boolean } = {}): PathInput {
  return { kind: "path", d, filled: options.filled ?? false };
}

/**
 * A validated anatomy, carrying its part ids in the type system.
 *
 * The `K` parameter is the whole point: `defineAnimation` is generic over it,
 * so animating a part that does not exist is a compile error rather than a
 * silent no-op. At three icons a typo is obvious; at five hundred, an animation
 * that quietly does nothing can sit in the library for months.
 */
export interface Paths<K extends string = string> {
  readonly ir: PathsIr;
  readonly ids: readonly K[];
}

/**
 * Declare an icon's parts.
 *
 * Declaration order is paint order: earlier entries render first, so later
 * parts sit on top. Authors control layering by moving lines rather than by
 * maintaining z-index numbers.
 *
 * ```ts
 * export const paths = definePaths({
 *   body: path("M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"),
 *   clapper: path("M10.3 21a1.94 1.94 0 0 0 3.4 0"),
 * });
 * ```
 */
export function definePaths<const T extends Record<string, PathInput>>(
  input: T,
): Paths<Extract<keyof T, string>> {
  const ir: Record<string, PartShape> = {};

  // Checked structurally rather than with a schema library. These run at module
  // load in a user's application, so they must cost nothing and pull in nothing
  // — the deep validation lives in `@rehover/schema` and runs during
  // `pnpm generate`, where being thorough is free.
  const entries = Object.entries(input);

  if (entries.length === 0) {
    throw new RehoverCompileError("definePaths() needs at least one part");
  }

  entries.forEach(([id, shape], order) => {
    if (!PART_ID_PATTERN.test(id)) {
      throw new RehoverCompileError(
        `"${id}" is not a valid part id — use camelCase starting with a lowercase letter`,
      );
    }

    if (!/^[Mm]/.test(shape.d)) {
      throw new RehoverCompileError("path data must begin with a move command", {
        part: id,
      });
    }

    ir[id] = {
      shape: { kind: shape.kind, d: shape.d },
      filled: shape.filled,
      order,
    };
  });

  return {
    ir,
    ids: Object.keys(input) as Extract<keyof T, string>[],
  };
}
