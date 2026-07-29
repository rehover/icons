import { defineAnimation, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 4, origin: "left center" } as any),
      waveInner: swing({ angle: 8, origin: "left center" } as any),
      waveOuter: swing({ angle: 12, origin: "left center" } as any),
    },
  },
});
