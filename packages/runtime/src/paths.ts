import { type PartShape, type PathsIr, pathsIrSchema } from "@rehover/schema";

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

  Object.entries(input).forEach(([id, shape], order) => {
    ir[id] = {
      shape: { kind: shape.kind, d: shape.d },
      filled: shape.filled,
      order,
    };
  });

  // Parsed eagerly so a malformed part id or path fails at module load, next to
  // the source that caused it, rather than surfacing later in the generator.
  const parsed = pathsIrSchema.parse(ir);

  return {
    ir: parsed,
    ids: Object.keys(input) as Extract<keyof T, string>[],
  };
}
