// @rehover runtime/types/animation.ts v0.1.0 70498d022896450c9dd4102085c04bb5e00c3f0e45cf11ade0b0d4212b16af7e
import type {
  AnimatableProp,
  Ease,
  KeyframeValue,
  Origin,
  PartId,
  ReducedMotionStrategy,
  StateName,
  Trigger,
} from "./primitives";

/**
 * The animation intermediate representation.
 *
 * The contract between the authoring DSL and every consumer: the Motion
 * renderer, the docs website, the validator, and any future CSS or Lottie
 * backend. Plain JSON with no ordering ambiguity — every part animates in
 * parallel, and anything that needs to happen "after" something else says so
 * with an explicit `delay`.
 *
 * The `sequence()` and `stagger()` authoring helpers exist precisely so authors
 * can think in terms of ordering while the IR stays free of it.
 */

/** The IR schema version. Bump only for genuinely breaking shape changes. */
export const ANIMATION_IR_VERSION = 1;

/**
 * How a part gets from its current values to its target values.
 *
 * Durations and delays are milliseconds throughout the IR. Motion's API takes
 * seconds; the renderer converts at the boundary. Milliseconds are used here
 * because icon timings are naturally expressed in tens-of-ms and float seconds
 * make specs read badly (`0.08` vs `80`).
 */
export interface TransitionIr {
  /** Milliseconds. Ignored when `ease.type === "spring"`. */
  duration: number;
  /** Milliseconds to wait before starting. This is how ordering is expressed. */
  delay: number;
  ease: Ease;
  /** 0 plays once. -1 repeats forever. */
  repeat: number;
  repeatType: "loop" | "reverse" | "mirror";
  /**
   * Normalised waypoint offsets for multi-keyframe values, ascending from 0
   * to 1. When present, its length must match every keyframe array's length.
   *
   * Explicitly `| undefined` rather than merely optional. Under
   * `exactOptionalPropertyTypes` those are different types, and producers of
   * IR — including anything round-tripped through JSON or a schema parse — may
   * legitimately hand back the key with an undefined value.
   */
  times?: number[] | undefined;
}

/** What one part does in one state. */
export interface PartStateIr {
  keyframes: Partial<Record<AnimatableProp, KeyframeValue>>;
  transition: TransitionIr;
}

/** Everything the renderer needs to know about one part's motion. */
export interface PartIr {
  /** Pivot for this part's transforms, in its own bounding-box space. */
  origin: Origin;
  /** State name -> what this part does there. A part may omit states it ignores. */
  states: Record<StateName, PartStateIr>;
}

/** A fully compiled, renderer-ready icon animation. */
export interface AnimationIr {
  version: typeof ANIMATION_IR_VERSION;
  /** Default driver. Overridable per-usage via the `trigger` prop. */
  trigger: Trigger;
  /** The state the icon renders in before anything happens. */
  initialState: StateName;
  reducedMotion: ReducedMotionStrategy;
  /** Declared states, in author order. Drives the docs UI's state switcher. */
  states: StateName[];
  parts: Record<PartId, PartIr>;
}
