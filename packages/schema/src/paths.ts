import { z } from "zod";
import { partIdSchema } from "./primitives.js";

/**
 * Zod schemas for an icon's drawable anatomy.
 *
 * The types and canvas constants live in `@rehover/runtime/types`; this
 * validates against them during `pnpm generate`.
 */

export const shapeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("path"),
    /**
     * SVG path data. Not fully parsed here — `validateGeometry` in the registry
     * does the deeper checks (command validity, in-bounds coordinates) where it
     * can report a useful file and part name.
     */
    d: z.string().min(1).regex(/^[Mm]/, "Path data must begin with a move command"),
  }),
]);

export const partShapeSchema = z.object({
  shape: shapeSchema,
  filled: z.boolean(),
  order: z.number().int().min(0),
});

export const pathsIrSchema = z
  .record(partIdSchema, partShapeSchema)
  .refine((parts) => Object.keys(parts).length > 0, {
    message: "An icon must declare at least one part",
  });
