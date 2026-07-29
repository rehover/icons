import { defineAnimation, shift } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      topLeft: shift({ x: 2.5, y: 2.5, duration: 250, ease: "smooth" }),
      topRight: shift({ x: -2.5, y: 2.5, duration: 250, ease: "smooth" }),
      bottomLeft: shift({ x: 2.5, y: -2.5, duration: 250, ease: "smooth" }),
      bottomRight: shift({ x: -2.5, y: -2.5, duration: 250, ease: "smooth" }),
    },
  },
});
