import { defineAnimation, shift, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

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
export default defineAnimation(paths, {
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
