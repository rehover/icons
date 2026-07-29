import { at, defineAnimation, follow, pulse } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      dot: pulse({
        scale: 1.3,
        lift: -3,
        origin: at(12, 20),
        duration: 500,
      }),
      innerArc: follow("dot", {
        lag: 80,
        gain: 1.3,
      }),
      outerArc: follow("innerArc", {
        lag: 90,
        gain: 1.15,
      }),
    },
  },
});
