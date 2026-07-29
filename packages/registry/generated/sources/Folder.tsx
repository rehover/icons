// @rehover folder v0.1.0 9349f1720432451e0e2e7a949b1065ffc056128e35a8214201ddba40fa53a4c3
"use client";

/**
 * Folder — A folder whose flap lifts open and settles while you hover it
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
  path,
  pulse,
  shift,
} from "@/components/rehover/runtime";

const paths = definePaths({
  back: path("M2 10V5a2 2 0 0 1 2-2h4.5l2 3h9.5a2 2 0 0 1 2 2v2"),
  paper: path("M7 16V9a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v7"),
  front: path("M22 10v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8z"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      back: pulse({ scale: [1, 0.95, 1], origin: at(12, 20), duration: 400 }),
      front: pulse({ scale: [1, 0.95, 1], origin: at(12, 20), duration: 400 }),
      paper: shift({ y: [0, 1.5, -4.5, -4], duration: 500 }),
    },
  },
});

export const Folder = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Folder",
});

export default Folder;
