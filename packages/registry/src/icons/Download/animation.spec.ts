import { at, defineAnimation, follow, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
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
