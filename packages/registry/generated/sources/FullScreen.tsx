// @rehover full-screen v0.1.0 4b9df005ddb96a28fc3de4d69cfdc313d638dd43106f9275a03fa6f55f567b8d
"use client";

/**
 * FullScreen — Corners expand outward to indicate maximizing the view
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
  topLeft: path("M8 3H3v5"),
  topRight: path("M16 3h5v5"),
  bottomRight: path("M16 21h5v-5"),
  bottomLeft: path("M8 21H3v-5"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      topLeft: shift({ x: -2, y: -2, ease: "swingy" }),
      topRight: shift({ x: 2, y: -2, ease: "swingy" }),
      bottomRight: shift({ x: 2, y: 2, ease: "swingy" }),
      bottomLeft: shift({ x: -2, y: 2, ease: "swingy" }),
    },
  },
});

export const FullScreen = createIcon({
  paths: paths.ir,
  animation,
  displayName: "FullScreen",
});

export default FullScreen;
