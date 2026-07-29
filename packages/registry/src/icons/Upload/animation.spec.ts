import { defineAnimation, keyframes } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      arrow: keyframes(
        {
          y: [0, -8, 8, 0],
          opacity: [1, 0, 0, 1],
        },
        { duration: 600 },
      ),
      tray: keyframes(
        {
          y: [0, 2, 0],
        },
        { duration: 600 },
      ),
    },
  },
});
