import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  topLeft: path("M3 8h5V3"),
  topRight: path("M21 8h-5V3"),
  bottomLeft: path("M3 16h5v5"),
  bottomRight: path("M21 16h-5v5"),
});
