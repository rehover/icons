// @rehover heart v0.1.0 a1377919a2c4ce891e0f137313dff4c5973028e0fb5a36a4b14d3ec23b4cbbb8
"use client";

/**
 * Heart — A heart that beats twice and keeps going while you hover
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
  pulse,
} from "@/components/rehover/runtime";

/**
 * Heart's anatomy.
 *
 * One part. A heartbeat is a whole-body motion — splitting the shape into
 * lobes would let them beat fractionally out of step, which reads as a
 * rendering glitch rather than a pulse.
 *
 * Drawn as two arcs meeting at a notch, symmetrical about x = 12, so scaling
 * from the centre stays balanced.
 */
const paths = definePaths({
  body: path("M12 20.5 3.9 12.4a5 5 0 0 1 7.1-7l1 1 1-1a5 5 0 0 1 7.1 7z"),
});

/**
 * How Heart moves.
 *
 * A double beat — lub-dub — that keeps going while the pointer stays.
 *
 * The scale waypoints are deliberately asymmetric: a strong contraction, a dip
 * below rest, then a weaker echo before settling. Even spacing produces a
 * throb, not a heartbeat; the second beat has to be visibly smaller than the
 * first or the whole thing reads as mechanical.
 *
 * `lift` is not a second hand-authored array. The compiler derives the vertical
 * envelope from the scale profile, so the heart is highest at exactly the
 * moment it is largest, and retuning the beat cannot leave the two out of sync.
 *
 * `repeat: "whileActive"` because a heart that beats once and stops looks like
 * it has died.
 */
const animation = defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      body: pulse({
        scale: [1, 1.16, 0.97, 1.08, 1],
        lift: -1,
        duration: 680,
        repeat: "whileActive",
      }),
    },
  },
});

export const Heart = createIcon({
  paths: paths.ir,
  animation,
  displayName: "Heart",
});

export default Heart;
