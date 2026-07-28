import { z } from "zod";
import { partIdSchema } from "./primitives.js";

/**
 * The drawable anatomy of an icon.
 *
 * Every icon is authored on a 24x24 canvas with a 2px nominal stroke. Those
 * numbers are baked into the schema rather than left to convention because
 * mixed canvas sizes are unfixable once a few hundred icons exist.
 */

/** The canvas every Rehover icon is authored on. */
export const ICON_VIEWBOX_SIZE = 24;

/** The nominal stroke width icons are drawn at, before user scaling. */
export const ICON_DEFAULT_STROKE_WIDTH = 2;

/**
 * A drawable shape.
 *
 * Modelled as a discriminated union with a single member today. That is
 * deliberate: filled icons, and later `circle`/`rect` primitives, can be added
 * as new variants without changing the IR version or touching any existing
 * icon. A bare `{ d: string }` would have made that a breaking change.
 */
export const shapeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("path"),
    /**
     * SVG path data. Not fully parsed here — `validateIconGeometry` in the
     * registry does the deeper checks (command validity, in-bounds coordinates)
     * where it can report a useful file and part name.
     */
    d: z.string().min(1).regex(/^[Mm]/, "Path data must begin with a move command"),
  }),
]);

export type Shape = z.infer<typeof shapeSchema>;

/** A single named, drawable piece of an icon. */
export const partShapeSchema = z.object({
  shape: shapeSchema,
  /**
   * Filled rather than stroked. Outline icons — the default — are stroked, so
   * this is `false` for the entire initial set. Present now so the filled icon
   * style described in the roadmap needs no schema change.
   */
  filled: z.boolean(),
  /**
   * Paint order, ascending. Derived from declaration order in `definePaths`,
   * so authors control layering by moving lines rather than by counting.
   */
  order: z.number().int().min(0),
});

export type PartShape = z.infer<typeof partShapeSchema>;

/** The full anatomy of an icon, keyed by part id. */
export const pathsIrSchema = z
  .record(partIdSchema, partShapeSchema)
  .refine((parts) => Object.keys(parts).length > 0, {
    message: "An icon must declare at least one part",
  });

export type PathsIr = z.infer<typeof pathsIrSchema>;
