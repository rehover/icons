import { z } from "zod";

/**
 * Shared primitives used across the paths, animation, and metadata schemas.
 *
 * Everything in this file is deliberately plain data. No functions, no classes,
 * nothing that survives a `JSON.parse(JSON.stringify(x))` round trip poorly.
 * That property is what lets the website, the validator, and the CLI all read
 * an icon without executing React.
 */

/**
 * A part identifier, e.g. `"body"` or `"clapper"`.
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

export type PartId = z.infer<typeof partIdSchema>;

/**
 * A state name, e.g. `"rest"` or `"active"`.
 *
 * Every icon must declare at least `rest`; see `animationIrSchema`.
 */
export const stateNameSchema = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z][a-zA-Z0-9]*$/, "State names must be camelCase");

export type StateName = z.infer<typeof stateNameSchema>;

/** The canonical resting state. Present on every icon. */
export const REST_STATE = "rest";

/** The state a trigger moves an icon into when engaged. */
export const ACTIVE_STATE = "active";

/**
 * How an icon's animation is driven.
 *
 * The trigger is intentionally NOT part of the motion description. The same
 * compiled animation can be driven by any of these, which is how the docs site
 * can replay an icon on click while the user's app runs it on hover, and how
 * animated loaders later reuse the same machinery with `always`.
 */
export const triggerSchema = z.enum([
  /** Pointer enter/leave. The default for most icons. */
  "hover",
  /** Pointer down/up. Better for touch-primary surfaces. */
  "tap",
  /** Keyboard focus. Always layered on alongside hover/tap for a11y. */
  "focus",
  /** Plays once when scrolled into the viewport. */
  "inView",
  /** Runs continuously from mount. Loaders and spinners. */
  "always",
  /** Driven entirely by the `state` prop. No internal event wiring. */
  "controlled",
]);

export type Trigger = z.infer<typeof triggerSchema>;

/**
 * What to do when the user has asked for reduced motion.
 *
 * This is honoured by the runtime, not by individual icons, so the behaviour is
 * consistent across every icon in a project and cannot be forgotten by an
 * icon author.
 */
export const reducedMotionSchema = z.enum([
  /** Jump straight to the active state's final values. State changes, motion doesn't. */
  "static",
  /** Replace all motion with a short opacity cross-fade. */
  "opacity",
  /** Ignore the trigger entirely. The icon never leaves `rest`. */
  "none",
]);

export type ReducedMotionStrategy = z.infer<typeof reducedMotionSchema>;

/**
 * Properties an animation may target.
 *
 * Restricted to compositor-friendly properties on purpose: transforms and
 * opacity never trigger layout or paint, so a page with 200 animated icons
 * stays at 60fps. `pathLength` is the one exception and is safe because SVG
 * stroke dashing is also GPU-composited in every browser we target.
 *
 * Adding a property here is a breaking IR change. Think hard before doing it.
 */
export const animatablePropSchema = z.enum([
  "x",
  "y",
  "scale",
  "scaleX",
  "scaleY",
  "rotate",
  "opacity",
  "pathLength",
]);

export type AnimatableProp = z.infer<typeof animatablePropSchema>;

/**
 * A keyframe value: either a single target, or a list of waypoints.
 *
 * A bare number means "animate from wherever you are to here". An array means
 * "pass through each of these", which is how a bell swings back and forth or a
 * heart double-beats.
 */
export const keyframeValueSchema = z.union([
  z.number().finite(),
  z.array(z.number().finite()).min(2).max(16),
]);

export type KeyframeValue = z.infer<typeof keyframeValueSchema>;

/**
 * An easing curve.
 *
 * Serialisable by construction — a cubic bezier is four numbers, a spring is
 * three. We never store a function, which is what keeps the IR JSON-safe.
 */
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

export type Ease = z.infer<typeof easeSchema>;

/**
 * Where a part's transforms pivot from, in normalised bounding-box space.
 *
 * `{ x: 0.5, y: 0 }` is the top-centre of *that part's own* bounding box, not
 * the icon's. The renderer achieves this with `transform-box: fill-box`, which
 * is why a bell can swing from its mount rather than from the middle of the
 * 24x24 canvas. Getting this wrong is the single most common way animated icon
 * sets end up looking subtly broken.
 */
export const originSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

export type Origin = z.infer<typeof originSchema>;

/** Human-friendly origin names, resolved to coordinates at compile time. */
export const NAMED_ORIGINS = {
  center: { x: 0.5, y: 0.5 },
  top: { x: 0.5, y: 0 },
  bottom: { x: 0.5, y: 1 },
  left: { x: 0, y: 0.5 },
  right: { x: 1, y: 0.5 },
  topLeft: { x: 0, y: 0 },
  topRight: { x: 1, y: 0 },
  bottomLeft: { x: 0, y: 1 },
  bottomRight: { x: 1, y: 1 },
} as const satisfies Record<string, Origin>;

export type NamedOrigin = keyof typeof NAMED_ORIGINS;

/** Either a named origin or explicit normalised coordinates. */
export type OriginInput = NamedOrigin | Origin;

/** Resolve an origin input to concrete normalised coordinates. */
export function resolveOrigin(input: OriginInput): Origin {
  return typeof input === "string" ? NAMED_ORIGINS[input] : input;
}
