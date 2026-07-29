import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  topLeft: path("M8 3H3v5"),
  topRight: path("M16 3h5v5"),
  bottomRight: path("M16 21h5v-5"),
  bottomLeft: path("M8 21H3v-5"),
});
