// @rehover download v0.1.0 c98056d5701a0bcc2820c1cfe1c7a91aa7b149379ba1241fd9ddc58a14dc4372
"use client";

/**
 * Download — Arrow pointing downward into a horizontal tray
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
  arrow: path("M12 4v11 M8.5 11.5 12 15l3.5-3.5"),
  tray: path("M5 18h14"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      arrow: swing({
        angle: 8,
        origin: at(12, 18),
        cycles: 2,
        duration: 600,
      }),
      tray: follow("arrow", {
        lag: 70,
        gain: 0.35,
      }),
    },
  },
});

export const Download = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Download",
});

export default Download;
