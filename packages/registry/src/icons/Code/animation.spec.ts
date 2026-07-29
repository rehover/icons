import { defineAnimation, shift } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      leftBracket: shift({ x: -2.5, duration: 350, ease: "smooth" }),
      rightBracket: shift({ x: 2.5, duration: 350, ease: "smooth", delay: 40 }),
    },
  },
});
