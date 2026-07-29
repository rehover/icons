// @rehover logout v0.1.0 5e37aec8cb98750e58788b7e790555e175f7b0a9903bb2dbaf179fcf8343cd2e
"use client";

/**
 * Logout — A door with an arrow pointing outward to indicate signing out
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
  door: path("M6 4H14V20H6M10 12H20M17 9L20 12L17 15"),
});

// animation.spec.ts

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      door: shift({ x: 3, duration: 350 }),
    },
  },
});

export const Logout = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Logout",
});

export default Logout;
