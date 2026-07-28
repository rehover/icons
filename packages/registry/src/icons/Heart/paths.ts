import { definePaths, path } from "@rehover/runtime/compiler";

/**
 * Heart's anatomy.
 *
 * One part. A heartbeat is a whole-body motion — splitting the shape into
 * lobes would let them beat fractionally out of step, which reads as a
 * rendering glitch rather than a pulse.
 *
 * Drawn as two arcs meeting at a notch, symmetrical about x = 12, so scaling
 * from the centre stays balanced.
 */
export const paths = definePaths({
  body: path("M12 20.5 3.9 12.4a5 5 0 0 1 7.1-7l1 1 1-1a5 5 0 0 1 7.1 7z"),
});
