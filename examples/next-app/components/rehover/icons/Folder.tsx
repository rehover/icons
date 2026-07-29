// @rehover folder v0.1.0 dd1f0a47a316fa7d9310b09af3211286fdc50318e1d56fdf3b6cd6efae297e2f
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
  createIcon,
  defineAnimation,
  definePaths,
  path,
  shift,
  swing,
} from "@/components/rehover/runtime";

/**
 * Folder's anatomy.
 *
 * A back panel with the tab, and a front flap drawn over it. Declaration order
 * is paint order, so `flap` sits on top — which is what makes lifting it reveal
 * the back rather than punch a hole in the icon.
 *
 * The flap's hinge is its own bottom-left corner, so this one needs no absolute
 * pivot: a named `bottomLeft` origin lands exactly on the hinge and keeps doing
 * so if the shape is ever redrawn.
 */
const paths = definePaths({
  back: path("M3 10V5.5A1.5 1.5 0 0 1 4.5 4h4.2l2.3 3h8.5A1.5 1.5 0 0 1 21 8.5V10z"),
  flap: path("M3 10h18v8.5A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5z"),
});

/**
 * How Folder moves.
 *
 * The flap lifts on its hinge and stays open, then the back panel settles up
 * behind it.
 *
 * `hold: true` is the point of this icon. A folder that opens and immediately
 * snaps shut while the pointer is still on it is not a folder opening — it is a
 * twitch. Holding a position for the duration of a state is something a flat
 * list of animation steps cannot express, and it is why the runtime models
 * states rather than sequences.
 *
 * Holding also selects a spring by default, which is the right physics here:
 * the flap arrives, overshoots slightly, and settles, instead of stopping dead
 * at its target angle.
 *
 * The back panel's small delayed lift is secondary motion. Nobody consciously
 * notices it; without it the flap looks like it is moving in front of a
 * photograph.
 */
const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      flap: swing({ angle: -11, origin: "bottomLeft", hold: true, ease: "bounce" }),
      back: shift({ y: -0.6, delay: 70, ease: "settle" }),
    },
  },
});

export const Folder = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Folder",
});

export default Folder;
