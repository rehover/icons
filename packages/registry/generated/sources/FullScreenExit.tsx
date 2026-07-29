// @rehover full-screen-exit v0.1.0 d8c2ce4cf1d20f47511558be8c0792cfee5dc7b76033adc085ffa1593ea09647
"use client";

/**
 * FullScreenExit — Exits fullscreen mode by collapsing the view back to its original size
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
  topLeft: path("M3 8h5V3"),
  topRight: path("M21 8h-5V3"),
  bottomLeft: path("M3 16h5v5"),
  bottomRight: path("M21 16h-5v5"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      topLeft: shift({ x: 2.5, y: 2.5, duration: 250, ease: "smooth" }),
      topRight: shift({ x: -2.5, y: 2.5, duration: 250, ease: "smooth" }),
      bottomLeft: shift({ x: 2.5, y: -2.5, duration: 250, ease: "smooth" }),
      bottomRight: shift({ x: -2.5, y: -2.5, duration: 250, ease: "smooth" }),
    },
  },
});

export const FullScreenExit = createIcon({
  paths: paths.ir,
  animation,
  displayName: "FullScreenExit",
});

export default FullScreenExit;
