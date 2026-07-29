// @rehover logout v0.1.0 68b6de596e8a118e01816846b8640f55da8983699f43e254049e1206d45ccc33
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
  follow,
  path,
  shift,
} from "@/components/rehover/runtime";

const paths = definePaths({
  door: path("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"),
  arrow: path("M16 17l5-5-5-5M21 12H9"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      arrow: shift({ x: 4, duration: 300, ease: "snap" }),
      door: follow("arrow", { lag: 80, gain: 0.25 }),
    },
  },
});

export const Logout = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Logout",
});

export default Logout;
