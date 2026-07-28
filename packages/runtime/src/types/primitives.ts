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
 * Where a part's transforms pivot from, in normalised bounding-box space.
 *
 * `{ x: 0.5, y: 0 }` is the top-centre of *that part's own* bounding box, not
 * the icon's. The renderer achieves this with `transform-box: fill-box`, which
 * is why a bell can swing from its mount rather than from the middle of the
 * 24x24 canvas. Getting this wrong is the single most common way animated icon
 * sets end up looking subtly broken.
 */
export interface Origin {
  x: number;
  y: number;
}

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
