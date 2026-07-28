// @rehover bell v0.1.0 b031f80814fdf8f7e03e72d220e9aa47884e888ba188dd7982490baee6f88e52
"use client";

/**
 * Bell — A notification bell that swings and rings when you hover it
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

/**
 * Bell's anatomy.
 *
 * Two parts, because the clapper has to lag behind the shell. A single-path
 * bell can only rotate as one rigid object, which reads as a sign swinging
 * rather than a bell ringing — the delay between the two is the entire effect.
 *
 * The dome's apex sits at (12, 3). That point is the bell's mount, and both
 * parts pivot around it; see `animation.spec.ts`.
 */
const paths = definePaths({
  body: path("M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 14 6 9"),
  clapper: path("M10.5 18.5a2 2 0 0 0 3 0"),
});

/**
 * How Bell moves.
 *
 * The bell swings from its mount and the clapper trails behind it.
 *
 * Both parts pivot at `at(12, 3)` — the apex of the dome, in canvas
 * coordinates. This is precisely the case bounding-box origins cannot express:
 * the clapper hangs *inside* the bell, so pivoting it at its own centre would
 * make it rock in place while the shell swung around it. Sharing one absolute
 * pivot is what makes the two read as a single object.
 *
 * The lag is what sells it. A clapper rigidly attached to the shell looks like
 * a decal; one that arrives 80ms late and swings 35% further looks like it is
 * being thrown by the motion.
 */
const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 11, origin: at(12, 3), cycles: 2, duration: 700 }),
      clapper: follow("body", { lag: 80, gain: 1.35 }),
    },
  },
});

export const Bell = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Bell",
});

export default Bell;
