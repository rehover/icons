import { at, defineAnimation, follow, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      topLayer: swing({ angle: -8, origin: at(12, 7), cycles: 2, duration: 600 }),
      middleLayer: follow("topLayer", { lag: 100, gain: 0.9 }),
      bottomLayer: follow("middleLayer", { lag: 100, gain: 0.8 }),
    },
  },
});
