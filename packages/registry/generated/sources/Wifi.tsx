// @rehover wifi v0.1.0 714286a03c0bf973ae141a5bad86bbcdc0f94dab9244d190a0b22b29272c399e
"use client";

/**
 * Wifi — A wireless network connection signal emitting outward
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
  pulse,
} from "@/components/rehover/runtime";

const paths = definePaths({
  outerArc: path("M5 13a10 10 0 0 1 14 0"),
  innerArc: path("M8.5 16.5a5 5 0 0 1 7 0"),
  dot: path("M12 20.5v-1"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      dot: pulse({
        scale: 1.3,
        lift: -3,
        origin: at(12, 20),
        duration: 500,
      }),
      innerArc: follow("dot", {
        lag: 80,
        gain: 1.3,
      }),
      outerArc: follow("innerArc", {
        lag: 90,
        gain: 1.15,
      }),
    },
  },
});

export const Wifi = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Wifi",
});

export default Wifi;
