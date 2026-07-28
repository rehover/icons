import { at, defineAnimation, follow, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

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
export default defineAnimation(paths, {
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
