// @rehover runtime/timing.ts v0.1.0 140488de9158ac4d22f2ba88f15bf6514966d4ed801b09adcf19d09bffa08ebf
import { type EaseInput, isSpring, resolveEase } from "./easing";
import { DEFAULT_DURATIONS, type Gesture, SPRING_NOMINAL_MS } from "./gestures";

/**
 * Timing rules shared by the compiler and the sequencing combinators.
 *
 * Both need to answer "how long does this gesture take?" and "what curve does
 * it use if the author didn't say?". Keeping the answers in one place stops
 * `sequence()` from computing delays against different assumptions than the
 * compiler renders with — a bug that would show up as gestures overlapping by
 * a few dozen milliseconds and be miserable to track down.
 */

/** The curve a gesture uses when the author does not choose one. */
export function defaultEaseFor(gesture: Gesture): EaseInput {
  switch (gesture.kind) {
    case "swing":
      // Holding settles at a position, which is what springs are for.
      // Oscillating passes through waypoints, which needs a defined duration.
      return gesture.options.hold === true ? "settle" : "smooth";
    case "pulse":
      return "heartbeat";
    case "follow":
      // Inherited from the followed gesture; never consulted.
      return "smooth";
    default:
      return "smooth";
  }
}

/**
 * How long a gesture occupies the timeline, in milliseconds.
 *
 * Used only for sequencing arithmetic. Springs report `SPRING_NOMINAL_MS`
 * because they have no real duration.
 */
export function gestureDuration(gesture: Gesture): number {
  if (gesture.kind === "follow") {
    // A follower finishes `lag` after the thing it follows. Without resolving
    // the source we can only approximate, which is good enough for ordering.
    return DEFAULT_DURATIONS.follow + gesture.options.lag;
  }

  const ease = resolveEase(gesture.options.ease ?? defaultEaseFor(gesture));

  return isSpring(ease)
    ? SPRING_NOMINAL_MS
    : (gesture.options.duration ?? DEFAULT_DURATIONS[gesture.kind]);
}

/** Return a copy of a gesture with `delay` shifted by `offset` milliseconds. */
export function withDelay(gesture: Gesture, offset: number): Gesture {
  const delay = (gesture.options.delay ?? 0) + offset;

  switch (gesture.kind) {
    case "follow":
      return { ...gesture, options: { ...gesture.options, delay } };
    case "keyframes":
      return { ...gesture, options: { ...gesture.options, delay } };
    default:
      return { ...gesture, options: { ...gesture.options, delay } } as Gesture;
  }
}
