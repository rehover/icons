"use client";

/**
 * `@rehover/runtime` — everything an icon needs.
 *
 * This is the module a vendored runtime's `index.ts` mirrors, and the one
 * emitted icons import from. Its surface is deliberately small: once it is
 * sitting in users' repositories, renaming anything here is a breaking change
 * for anyone who has edited their copy.
 */

// Authoring and compilation.
export * from "./compiler.js";

// Rendering.
export { createIcon, type CreateIconOptions, type IconProps } from "./render/create-icon.js";

export {
  applyReducedMotion,
  toMotionTransition,
  toMotionVariants,
  toTransformStyle,
} from "./render/to-motion.js";

export {
  useIconState,
  type IconEventHandlers,
  type IconStateResult,
  type UseIconStateOptions,
} from "./render/use-icon-state.js";

// Re-exported so an icon file needs exactly one import, and so a vendored
// runtime is self-describing without a second dependency.
export {
  ICON_DEFAULT_STROKE_WIDTH,
  ICON_VIEWBOX_SIZE,
  REST_STATE,
  ACTIVE_STATE,
  type AnimationIr,
  type IconMetadata,
  type PathsIr,
  type ReducedMotionStrategy,
  type Trigger,
} from "@rehover/schema";
