import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  body: path("M3 15 V9 H7 L12 4 V20 L7 15 H3 Z"),
  waveInner: path(
    "M11 16 V8 Q12.2 8.55 12.84 9.65 T13.5 12 Q13.5 13.3 12.84 14.4 T11 16 Z",
  ),
  waveOuter: path(
    "M14 20.7 V18.7 Q16.25 18 17.63 16.18 T19 12 Q19 9.6 17.63 7.78 T14 5.28 V3.23 Q17.1 3.93 19.05 6.36 T21 12 Q21 15.15 19.05 17.55 T14 20.7 Z",
  ),
});
