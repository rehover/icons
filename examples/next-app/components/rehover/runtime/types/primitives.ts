// @rehover runtime/types/primitives.ts v0.1.0 2f3db3704b42d575102bff4d48d23e274981132cc1ad43643c05cbf1c1fd7104
/**
 * Core value types, owned by the runtime.
 *
 * These live here rather than in `@rehover/schema` for one decisive reason: the
 * runtime is the thing that gets copied into a user's project. Whatever it
 * imports, they inherit. Sourcing its types from a package that depends on Zod
 * would mean a vendored runtime dragged Zod along with it — and every icon in
 * every app would ship a schema validator to the browser to re-check data this
 * repository already proved correct at build time.
 *
 * So the direction is: the runtime defines the shapes, and `@rehover/schema`
 * builds Zod schemas *against* these types, with a compile-time assertion that
 * the two can never drift. Validation is a build concern; rendering is not.
 */

/** A part identifier, e.g. `"body"` or `"clapper"`. */
export type PartId = string;

/** A state name, e.g. `"rest"` or `"active"`. */
export type StateName = string;

/** The canonical resting state. Present on every icon. */
export const REST_STATE = "rest";

/** The state a trigger moves an icon into when engaged. */
export const ACTIVE_STATE = "active";

/**
 * How an icon's animation is driven.
 *
 * Deliberately not part of the motion description. The same compiled animation
 * can be driven by any of these, which is how the docs site replays an icon on
 * click while a user's app runs it on hover, and how animated loaders reuse the
 * same machinery with `always`.
 */
export type Trigger =
  /** Pointer enter/leave. The default for most icons. */
  | "hover"
  /** Pointer down/up. Better for touch-primary surfaces. */
  | "tap"
  /** Keyboard focus. Always layered alongside hover/tap for accessibility. */
  | "focus"
  /** Plays once when scrolled into the viewport. */
  | "inView"
  /** Runs continuously from mount. Loaders and spinners. */
  | "always"
  /** Driven entirely by the `state` prop. No internal event wiring. */
  | "controlled";

/** Every valid trigger, for runtime iteration and validation. */
export const TRIGGERS = [
  "hover",
  "tap",
  "focus",
  "inView",
  "always",
  "controlled",
] as const satisfies readonly Trigger[];

/**
 * What to do when the user has asked for reduced motion.
 *
 * Honoured by the runtime rather than by individual icons, so behaviour is
 * consistent across a project and cannot be forgotten by an icon author.
 */
export type ReducedMotionStrategy =
  /** Jump straight to the active state's final values. State changes, motion doesn't. */
  | "static"
  /** Replace all motion with a short opacity cross-fade. */
  | "opacity"
  /** Ignore the trigger entirely. The icon never leaves `rest`. */
  | "none";

export const REDUCED_MOTION_STRATEGIES = [
  "static",
  "opacity",
  "none",
] as const satisfies readonly ReducedMotionStrategy[];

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
export type AnimatableProp =
  | "x"
  | "y"
  | "scale"
  | "scaleX"
  | "scaleY"
  | "rotate"
  | "opacity"
  | "pathLength";

export const ANIMATABLE_PROPS = [
  "x",
  "y",
  "scale",
  "scaleX",
  "scaleY",
  "rotate",
  "opacity",
  "pathLength",
] as const satisfies readonly AnimatableProp[];

/**
 * A keyframe value: either a single target, or a list of waypoints.
 *
 * A bare number means "animate from wherever you are to here". An array means
 * "pass through each of these", which is how a bell swings back and forth or a
 * heart double-beats.
 */
export type KeyframeValue = number | number[];

/**
 * An easing curve.
 *
 * Serialisable by construction — a cubic bezier is four numbers, a spring is
 * three. No functions are ever stored, which is what keeps the IR JSON-safe.
 */
export type Ease =
  | { type: "linear" }
  | { type: "cubicBezier"; points: [number, number, number, number] }
  | { type: "spring"; stiffness: number; damping: number; mass: number };

/**
 * Where a part's transforms pivot from.
 *
 * Two coordinate spaces, because icons genuinely need both.
 *
 * `bbox` is normalised 0..1 within *that part's own* bounding box, so `top`
 * means the top of the shape whatever size or position it has. This is what
 * most parts want — a folder lid hinges at its own bottom-left corner, and the
 * author should not have to know where that lands on the canvas.
 *
 * `canvas` is absolute units in the 24x24 viewBox, and it exists for the case
 * bbox cannot express: parts that must pivot around a point outside themselves.
 * A bell's clapper hangs inside the bell and swings around the bell's *mount*;
 * pivoting it at its own centre makes it rock in place while the bell swings
 * around it. Any icon where several parts move as one rigid body needs this.
 *
 * Getting pivots wrong is the single most common way animated icon sets end up
 * looking subtly broken, which is why this is modelled explicitly rather than
 * left to whatever `transform-origin` happens to do.
 */
export type Origin =
  | { space: "bbox"; x: number; y: number }
  | { space: "canvas"; x: number; y: number };

/** Human-friendly bounding-box origins, resolved at compile time. */
export const NAMED_ORIGINS = {
  center: { space: "bbox", x: 0.5, y: 0.5 },
  top: { space: "bbox", x: 0.5, y: 0 },
  bottom: { space: "bbox", x: 0.5, y: 1 },
  left: { space: "bbox", x: 0, y: 0.5 },
  right: { space: "bbox", x: 1, y: 0.5 },
  topLeft: { space: "bbox", x: 0, y: 0 },
  topRight: { space: "bbox", x: 1, y: 0 },
  bottomLeft: { space: "bbox", x: 0, y: 1 },
  bottomRight: { space: "bbox", x: 1, y: 1 },
} as const satisfies Record<string, Origin>;

export type NamedOrigin = keyof typeof NAMED_ORIGINS;

/** Either a named bounding-box origin or an explicit one. */
export type OriginInput = NamedOrigin | Origin;

/**
 * A pivot at an absolute point on the 24x24 canvas.
 *
 * ```ts
 * body:    swing({ angle: 12, origin: at(12, 3) }),
 * clapper: follow("body", { lag: 80 }),
 * ```
 *
 * Use this when parts must move as one rigid body. Everything else should
 * prefer a named origin, which survives the shape being redrawn.
 */
export function at(x: number, y: number): Origin {
  return { space: "canvas", x, y };
}

/** Resolve an origin input to concrete coordinates. */
export function resolveOrigin(input: OriginInput): Origin {
  return typeof input === "string" ? NAMED_ORIGINS[input] : input;
}

/** Whether two origins describe the same pivot. */
export function sameOrigin(a: Origin, b: Origin): boolean {
  return a.space === b.space && a.x === b.x && a.y === b.y;
}
