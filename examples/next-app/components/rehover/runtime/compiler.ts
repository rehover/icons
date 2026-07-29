// @rehover runtime/compiler.ts v0.1.0 2183f9aa527c59663d503631f6b69e4c06ecf00bce9f9ecee336153130a2fa51
/**
 * `@rehover/runtime/compiler` — the authoring and compilation half.
 *
 * Importable from Node without pulling in React or Motion, which is what lets
 * the generator, the validator, and the CLI compile and inspect icons in a
 * plain script. Keeping this boundary intact is a design constraint: if a
 * change here starts requiring a DOM, something has drifted into the wrong
 * layer.
 */

export { RUNTIME_VERSION } from "./version";

export * from "./types/index";

export { definePaths, path, type PathInput, type Paths } from "./paths";

export { defineAnimation } from "./define-animation";

export {
  compileAnimation,
  type AnimationSpec,
  type StateGestures,
} from "./compile";

export {
  draw,
  fade,
  follow,
  keyframes,
  pulse,
  shift,
  swing,
  DEFAULT_DURATIONS,
  SPRING_NOMINAL_MS,
  type DrawOptions,
  type FadeOptions,
  type FollowOptions,
  type Gesture,
  type KeyframesOptions,
  type PivotOptions,
  type PulseOptions,
  type ShiftOptions,
  type SwingOptions,
  type TimingOptions,
} from "./gestures";

export { sequence, stagger } from "./combinators";

export {
  EASINGS,
  isSpring,
  resolveEase,
  type EaseInput,
  type EasingName,
} from "./easing";

export { IDENTITY_VALUES, identityOf, scaleDeviation } from "./identity";

export { defaultEaseFor, gestureDuration, withDelay } from "./timing";

export { RehoverCompileError } from "./errors";
