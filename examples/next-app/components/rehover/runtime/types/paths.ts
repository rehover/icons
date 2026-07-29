// @rehover runtime/types/paths.ts v0.1.0 3143db50b4c3edcf7ad57d61998b15c24f1f892ebb160e838db810a73610b6bf
import type { PartId } from "./primitives";

/**
 * The drawable anatomy of an icon.
 *
 * Every icon is authored on a 24x24 canvas with a 2px nominal stroke. Those
 * numbers are constants rather than convention because mixed canvas sizes are
 * unfixable once a few hundred icons exist.
 */

/** The canvas every Rehover icon is authored on. */
export const ICON_VIEWBOX_SIZE = 24;

/** The nominal stroke width icons are drawn at, before user scaling. */
export const ICON_DEFAULT_STROKE_WIDTH = 2;

/**
 * A drawable shape.
 *
 * A discriminated union with a single member today. That is deliberate: filled
 * icons, and later `circle`/`rect` primitives, can be added as new variants
 * without changing the IR version or touching any existing icon. A bare
 * `{ d: string }` would have made that a breaking change.
 */
export type Shape = { kind: "path"; d: string };

/** A single named, drawable piece of an icon. */
export interface PartShape {
  shape: Shape;
  /**
   * Filled rather than stroked. Outline icons — the default — are stroked, so
   * this is `false` for the entire initial set. Present now so the filled icon
   * style on the roadmap needs no schema change.
   */
  filled: boolean;
  /**
   * Paint order, ascending. Derived from declaration order in `definePaths`,
   * so authors control layering by moving lines rather than by counting.
   */
  order: number;
}

/** The full anatomy of an icon, keyed by part id. */
export type PathsIr = Record<PartId, PartShape>;
