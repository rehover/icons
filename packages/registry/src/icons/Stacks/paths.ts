import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  topLayer: path("M4 7l8-4 8 4"),
  middleLayer: path("M4 12l8 4 8-4"),
  bottomLayer: path("M4 17l8 4 8-4"),
});
