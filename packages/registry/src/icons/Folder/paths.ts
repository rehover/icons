import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  back: path("M2 10V5a2 2 0 0 1 2-2h4.5l2 3h9.5a2 2 0 0 1 2 2v2"),
  paper: path("M7 16V9a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v7"),
  front: path("M22 10v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8z"),
});
