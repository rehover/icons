import { defineAnimation, shift } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      topLeft: shift({ x: -2, y: -2, ease: "swingy" }),
      topRight: shift({ x: 2, y: -2, ease: "swingy" }),
      bottomRight: shift({ x: 2, y: 2, ease: "swingy" }),
      bottomLeft: shift({ x: -2, y: 2, ease: "swingy" }),
    },
  },
});
