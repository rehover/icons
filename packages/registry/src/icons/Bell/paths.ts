import { definePaths, path } from "@rehover/runtime/compiler";

/**
 * Bell's anatomy.
 *
 * Two parts, because the clapper has to lag behind the shell. A single-path
 * bell can only rotate as one rigid object, which reads as a sign swinging
 * rather than a bell ringing — the delay between the two is the entire effect.
 *
 * The dome's apex sits at (12, 3). That point is the bell's mount, and both
 * parts pivot around it; see `animation.spec.ts`.
 */
export const paths = definePaths({
  body: path("M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 14 6 9"),
  clapper: path("M10.5 18.5a2 2 0 0 0 3 0"),
});
