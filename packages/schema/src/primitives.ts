import {
  ANIMATABLE_PROPS,
  ICON_VIEWBOX_SIZE,
  REDUCED_MOTION_STRATEGIES,
  TRIGGERS,
} from "@rehover/runtime/types";
import { z } from "zod";

/**
 * Zod schemas for the runtime's core value types.
 *
 * The types themselves live in `@rehover/runtime/types`, not here. That
 * direction is deliberate: the runtime is what gets copied into a user's
 * project, so it cannot import a package that depends on Zod without dragging
 * Zod into their bundle. This package validates the runtime's shapes; it does
 * not define them.
 *
 * `src/contract.ts` asserts at compile time that every schema below still
 * produces exactly the type it claims to, so the two can never drift apart
 * silently.
 */

/**
 * A part identifier, e.g. `"body"`.
 *
 * Constrained to a JS-identifier-ish shape so generated code can use it as an
 * object key without quoting, and so it is safe to interpolate into a DOM id.
 */
export const partIdSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(
    /^[a-z][a-zA-Z0-9]*$/,
    "Part ids must be camelCase and start with a lowercase letter",
  );

/** A state name, e.g. `"rest"`. */
export const stateNameSchema = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z][a-zA-Z0-9]*$/, "State names must be camelCase");

/**
 * How an icon's animation is driven.
 *
 * Built from the runtime's own `TRIGGERS` array rather than a duplicated string
 * list, so adding a trigger cannot leave the validator behind.
 */
export const triggerSchema = z.enum(TRIGGERS);

/** What to do when the user has asked for reduced motion. */
export const reducedMotionSchema = z.enum(REDUCED_MOTION_STRATEGIES);

/** Properties an animation may target. */
export const animatablePropSchema = z.enum(ANIMATABLE_PROPS);

/** A keyframe value: either a single target, or a list of waypoints. */
export const keyframeValueSchema = z.union([
  z.number().finite(),
  z.array(z.number().finite()).min(2).max(16),
]);

/** An easing curve: a bezier is four numbers, a spring is three. */
export const easeSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("linear") }),
  z.object({
    type: z.literal("cubicBezier"),
    points: z.tuple([
      z.number().min(0).max(1),
      z.number(),
      z.number().min(0).max(1),
      z.number(),
    ]),
  }),
  z.object({
    type: z.literal("spring"),
    stiffness: z.number().positive(),
    damping: z.number().positive(),
    mass: z.number().positive(),
  }),
]);

/**
 * A transform pivot.
 *
 * The two spaces have genuinely different valid ranges — normalised for a
 * bounding box, canvas units for the viewBox — so they are validated
 * separately rather than sharing one permissive bound that would let a
 * fraction slip through where a coordinate was meant.
 */
export const originSchema = z.discriminatedUnion("space", [
  z.object({
    space: z.literal("bbox"),
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  }),
  z.object({
    space: z.literal("canvas"),
    x: z.number().min(0).max(ICON_VIEWBOX_SIZE),
    y: z.number().min(0).max(ICON_VIEWBOX_SIZE),
  }),
]);
