// @rehover runtime/gestures.ts v0.1.0 cb58bb4867071985b461a4aa6f34995da9ed82db39809514d3d8f4b932a366f4
import type { AnimatableProp, KeyframeValue, OriginInput } from "./types/index";
import type { EaseInput } from "./easing";

/**
 * The authoring vocabulary.
 *
 * Gestures are lazy descriptions, not animations. They carry intent â€” "this
 * swings", "this follows that" â€” and the compiler turns them into IR. Keeping
 * them inert is what allows `follow` to reference another part: at the time you
 * write it, the thing it follows may not have been compiled yet.
 *
 * The vocabulary is open. `keyframes()` drops straight to raw properties for
 * the icon that needs something no gesture covers, so the DSL never becomes a
 * ceiling.
 */

/** Timing options every gesture accepts. */
export interface TimingOptions {
  /**
   * Milliseconds to wait before starting.
   *
   * This is how *all* ordering is expressed. There is no implicit sequencing
   * anywhere in the system: two gestures with the same delay start together,
   * full stop. `sequence()` and `stagger()` are helpers that compute delays.
   */
  readonly delay?: number;
  /** Milliseconds. Ignored when the easing is a spring, which finds its own. */
  readonly duration?: number;
  readonly ease?: EaseInput;
  /**
   * How many extra times to play. `"whileActive"` loops for as long as the
   * icon stays in the state â€” a heartbeat while hovered, a spinner forever.
   */
  readonly repeat?: number | "whileActive";
  readonly repeatType?: "loop" | "reverse" | "mirror";
}

/** Options shared by gestures that transform a part around a pivot. */
export interface PivotOptions {
  /**
   * Pivot point in this part's own bounding box. Defaults to `center`.
   *
   * A bell must swing from `top`, a folder lid from `bottomLeft`. Getting this
   * wrong is the difference between an icon that feels physical and one that
   * feels like a rotating sticker.
   */
  readonly origin?: OriginInput;
}

export interface SwingOptions extends TimingOptions, PivotOptions {
  /** Peak rotation in degrees. Positive is clockwise. */
  readonly angle: number;
  /**
   * Full back-and-forth swings before coming to rest. Defaults to 2.
   * Each successive swing is damped, so the motion decays naturally.
   */
  readonly cycles?: number;
  /** Fraction of amplitude retained per half-swing. Defaults to 0.6. */
  readonly decay?: number;
  /**
   * Rotate to `angle` and stay there instead of swinging back.
   *
   * This is the folder lid: it opens and holds open for as long as the icon is
   * active, then returns when it leaves. A flat sequence of steps cannot
   * express a held end position, which is why states exist.
   */
  readonly hold?: boolean;
}

export interface PulseOptions extends TimingOptions, PivotOptions {
  /** Scale waypoints. A single number scales once and holds. */
  readonly scale: KeyframeValue;
  /** Vertical travel in canvas units, negative being up. Adds life to a pulse. */
  readonly lift?: number;
}

export interface ShiftOptions extends TimingOptions {
  /** Horizontal travel in canvas units. */
  readonly x?: KeyframeValue;
  /** Vertical travel in canvas units, negative being up. */
  readonly y?: KeyframeValue;
}

export interface DrawOptions extends TimingOptions {
  /** Starting stroke fraction. Defaults to 0. */
  readonly from?: number;
  /** Ending stroke fraction. Defaults to 1. */
  readonly to?: number;
}

export interface FadeOptions extends TimingOptions {
  /** Target opacity. */
  readonly to: number;
  /** Starting opacity. Omit to fade from wherever the part currently is. */
  readonly from?: number;
}

export interface FollowOptions extends TimingOptions {
  /** Milliseconds behind the followed part. This is the whole point. */
  readonly lag: number;
  /**
   * Amplitude multiplier. A bell's clapper swings slightly further than its
   * body, so `gain: 1.35` reads as the clapper being thrown by the motion
   * rather than rigidly attached to it.
   */
  readonly gain?: number;
}

export interface KeyframesOptions extends TimingOptions, PivotOptions {}

/** Discriminated union of every gesture the compiler understands. */
export type Gesture =
  | { readonly kind: "swing"; readonly options: SwingOptions }
  | { readonly kind: "pulse"; readonly options: PulseOptions }
  | { readonly kind: "shift"; readonly options: ShiftOptions }
  | { readonly kind: "draw"; readonly options: DrawOptions }
  | { readonly kind: "fade"; readonly options: FadeOptions }
  | {
      readonly kind: "follow";
      readonly source: string;
      readonly options: FollowOptions;
    }
  | {
      readonly kind: "keyframes";
      readonly values: Partial<Record<AnimatableProp, KeyframeValue>>;
      readonly options: KeyframesOptions;
    };

/**
 * Rotate back and forth around a pivot, damping to rest.
 *
 * ```ts
 * body: swing({ angle: 12, origin: "top", cycles: 2 })
 * ```
 */
export function swing(options: SwingOptions): Gesture {
  return { kind: "swing", options };
}

/**
 * Scale in and out, optionally lifting.
 *
 * ```ts
 * whole: pulse({ scale: [1, 1.18, 0.96, 1.08, 1], lift: -1.5 })
 * ```
 */
export function pulse(options: PulseOptions): Gesture {
  return { kind: "pulse", options };
}

/** Translate along one or both axes. */
export function shift(options: ShiftOptions): Gesture {
  return { kind: "shift", options };
}

/** Animate stroke drawing via `pathLength`. */
export function draw(options: DrawOptions = {}): Gesture {
  return { kind: "draw", options };
}

/** Animate opacity. */
export function fade(options: FadeOptions): Gesture {
  return { kind: "fade", options };
}

/**
 * Replay another part's motion, offset in time and optionally scaled.
 *
 * ```ts
 * body:    swing({ angle: 12, origin: "top" }),
 * clapper: follow("body", { lag: 80, gain: 1.35 }),
 * ```
 *
 * The compiler resolves this after the direct gestures, copying the source's
 * keyframes. It rejects references to parts that do not exist, parts that do
 * not move in this state, and follow chains that form a cycle.
 */
export function follow(source: string, options: FollowOptions): Gesture {
  return { kind: "follow", source, options };
}

/**
 * The escape hatch: raw animatable properties.
 *
 * Every closed vocabulary eventually meets the icon it cannot describe. Rather
 * than growing the gesture set indefinitely, this drops to the IR's own
 * property space while still going through the same validation and timing
 * machinery as everything else.
 *
 * ```ts
 * lid: keyframes({ rotate: [0, -24], y: [0, 0.5] }, { origin: "bottomLeft" })
 * ```
 */
export function keyframes(
  values: Partial<Record<AnimatableProp, KeyframeValue>>,
  options: KeyframesOptions = {},
): Gesture {
  return { kind: "keyframes", values, options };
}

/** Nominal durations used when a gesture does not specify one. */
export const DEFAULT_DURATIONS = {
  swing: 600,
  pulse: 620,
  shift: 300,
  draw: 500,
  fade: 200,
  follow: 600,
  keyframes: 400,
} as const satisfies Record<Gesture["kind"], number>;

/**
 * Assumed settling time for a spring, used only for sequencing arithmetic.
 *
 * A spring has no true duration. When `sequence()` needs to know when one ends
 * so the next can start, this stands in. It is deliberately generous: the
 * failure mode of guessing high is a small pause, and of guessing low is an
 * overlap that reads as a mistake.
 */
export const SPRING_NOMINAL_MS = 500;
