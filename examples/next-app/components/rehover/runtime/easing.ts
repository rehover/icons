// @rehover runtime/easing.ts v0.1.0 7d2eae3c11d9ca20165bd57bab03ecdfe0bdd41f9a403263218c9d7e2d8d90e5
import type { Ease } from "./types/index";

/**
 * Named easing curves.
 *
 * Icon authors pick a feel by name; the compiler resolves it to the numbers the
 * IR stores. Centralising these is what makes 500 icons feel like one family
 * rather than 500 individual opinions about what "smooth" means.
 *
 * Springs are used wherever motion should settle at a resting position (a bell
 * coming to rest, a folder lid falling open). Bezier curves are used wherever
 * the motion is a defined shape with a definite duration (a heartbeat).
 */
export const EASINGS = {
  /** Even rate of change. Rarely the right answer; useful for continuous loops. */
  linear: { type: "linear" },

  /** The house default. Gentle acceleration, decisive arrival. */
  smooth: { type: "cubicBezier", points: [0.4, 0, 0.2, 1] },

  /** Fast out of the gate, long tail. Good for things that fly into place. */
  snap: { type: "cubicBezier", points: [0.2, 0, 0, 1] },

  /** Slow start, fast finish. For motion that "falls". */
  anticipate: { type: "cubicBezier", points: [0.6, -0.05, 0.735, 0.045] },

  /**
   * Two-stage compression tuned for the heart's double-beat. Steep in, soft
   * out, so the second beat reads as an echo of the first rather than a repeat.
   */
  heartbeat: { type: "cubicBezier", points: [0.22, 1, 0.36, 1] },

  /** Comes to rest quickly with barely any overshoot. Restrained. */
  settle: { type: "spring", stiffness: 320, damping: 22, mass: 1 },

  /** Visible overshoot before settling. The folder lid. */
  bounce: { type: "spring", stiffness: 260, damping: 12, mass: 1 },

  /** Loose and heavy. Pendulum-like. */
  swingy: { type: "spring", stiffness: 180, damping: 14, mass: 1.2 },
} as const satisfies Record<string, Ease>;

/** Name of a preset easing curve. */
export type EasingName = keyof typeof EASINGS;

/** Either a preset name or a hand-specified curve. */
export type EaseInput = EasingName | Ease;

/** Resolve an easing input to the concrete curve stored in the IR. */
export function resolveEase(input: EaseInput): Ease {
  return typeof input === "string" ? EASINGS[input] : input;
}

/** Whether a curve is a spring, which makes any `duration` meaningless. */
export function isSpring(ease: Ease): boolean {
  return ease.type === "spring";
}
