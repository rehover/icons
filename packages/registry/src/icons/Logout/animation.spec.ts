import { defineAnimation, follow, shift } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      arrow: shift({ x: 4, duration: 300, ease: "snap" }),
      door: follow("arrow", { lag: 80, gain: 0.25 }),
    },
  },
});
