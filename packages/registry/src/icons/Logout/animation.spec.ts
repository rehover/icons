// animation.spec.ts
import { defineAnimation, shift } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      door: shift({ x: 3, duration: 350 }),
    },
  },
});
