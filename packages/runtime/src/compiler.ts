/**
 * `@rehover/runtime/compiler` — the authoring and compilation half.
 *
 * Importable from Node without pulling in React or Motion, which is what lets
 * the generator, the validator, and the CLI compile and inspect icons in a
 * plain script. Keeping this boundary intact is a design constraint: if a
 * change here starts requiring a DOM, something has drifted into the wrong
 * layer.
 */

export { RUNTIME_VERSION } from "./version.js";

export * from "./types/index.js";

export { definePaths, path, type PathInput, type Paths } from "./paths.js";

export { defineAnimation } from "./define-animation.js";

export {
  compileAnimation,
  type AnimationSpec,
  type StateGestures,
} from "./compile.js";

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
} from "./gestures.js";

export { sequence, stagger } from "./combinators.js";

export {
  EASINGS,
  isSpring,
  resolveEase,
  type EaseInput,
  type EasingName,
} from "./easing.js";

export { IDENTITY_VALUES, identityOf, scaleDeviation } from "./identity.js";

export { defaultEaseFor, gestureDuration, withDelay } from "./timing.js";

export { RehoverCompileError } from "./errors.js";
