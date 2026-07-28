import { defineAnimation, pulse } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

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
export default defineAnimation(paths, {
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
