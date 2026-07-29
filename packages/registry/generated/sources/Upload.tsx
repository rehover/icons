// @rehover upload v0.1.0 fe303830a0bcdfa4556e27b8447738f1e9918b65ef12e82837783c044478f19a
"use client";

/**
 * Upload — Arrow pointing upward out of a horizontal tray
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
  keyframes,
  path,
} from "@/components/rehover/runtime";

const paths = definePaths({
  arrow: path("M17 8L12 3L7 8M12 3v12"),
  tray: path("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      arrow: keyframes(
        {
          y: [0, -8, 8, 0],
          opacity: [1, 0, 0, 1],
        },
        { duration: 600 },
      ),
      tray: keyframes(
        {
          y: [0, 2, 0],
        },
        { duration: 600 },
      ),
    },
  },
});

export const Upload = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Upload",
});

export default Upload;
