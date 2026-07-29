import { at, defineAnimation, pulse, shift } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      back: pulse({ scale: [1, 0.95, 1], origin: at(12, 20), duration: 400 }),
      front: pulse({ scale: [1, 0.95, 1], origin: at(12, 20), duration: 400 }),
      paper: shift({ y: [0, 1.5, -4.5, -4], duration: 500 }),
    },
  },
});
