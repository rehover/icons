// @rehover code v0.1.0 c046bdeae07275562e08fa347a6583b24e2d447ebb89218d050890ac5b384a08
"use client";

/**
 * Code — Paired angle brackets representing source code
 *
 * This file is yours. Edit the paths, retune the animation, rename it —
 * nothing in Rehover depends on it staying as generated.
 *
 * Re-running `rehover update` will notice your changes and ask before
 * touching them, so edits are safe to make.
 */

import {
  createIcon,
  defineAnimation,
  definePaths,
  path,
  shift,
} from "@/components/rehover/runtime";

const paths = definePaths({
  leftBracket: path("M10 17.5 L5.5 12 L10 6.5"),
  rightBracket: path("M14 6.5 L18.5 12 L14 17.5"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      leftBracket: shift({ x: -2.5, duration: 350, ease: "smooth" }),
      rightBracket: shift({ x: 2.5, duration: 350, ease: "smooth", delay: 40 }),
    },
  },
});

export const Code = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Code",
});

export default Code;
