import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  outerArc: path("M5 13a10 10 0 0 1 14 0"),
  innerArc: path("M8.5 16.5a5 5 0 0 1 7 0"),
  dot: path("M12 20.5v-1"),
});
