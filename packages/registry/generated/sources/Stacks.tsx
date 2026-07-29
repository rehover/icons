// @rehover stacks v0.1.0 17c762c8971a85a34b40484a5cb977fa709b2c166ab89bb12905b243e31022f2
"use client";

/**
 * Stacks — Three stacked layers that ripple outward on hover
 *
 * This file is yours. Edit the paths, retune the animation, rename it —
 * nothing in Rehover depends on it staying as generated.
 *
 * Re-running `rehover update` will notice your changes and ask before
 * touching them, so edits are safe to make.
 */

import {
  at,
  createIcon,
  defineAnimation,
  definePaths,
  follow,
  path,
  swing,
} from "@/components/rehover/runtime";

const paths = definePaths({
  topLayer: path("M4 7l8-4 8 4"),
  middleLayer: path("M4 12l8 4 8-4"),
  bottomLayer: path("M4 17l8 4 8-4"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      topLayer: swing({ angle: -8, origin: at(12, 7), cycles: 2, duration: 600 }),
      middleLayer: follow("topLayer", { lag: 100, gain: 0.9 }),
      bottomLayer: follow("middleLayer", { lag: 100, gain: 0.8 }),
    },
  },
});

export const Stacks = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Stacks",
});

export default Stacks;
