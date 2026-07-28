import { definePaths, path } from "@rehover/runtime/compiler";

/**
 * Folder's anatomy.
 *
 * A back panel with the tab, and a front flap drawn over it. Declaration order
 * is paint order, so `flap` sits on top — which is what makes lifting it reveal
 * the back rather than punch a hole in the icon.
 *
 * The flap's hinge is its own bottom-left corner, so this one needs no absolute
 * pivot: a named `bottomLeft` origin lands exactly on the hinge and keeps doing
 * so if the shape is ever redrawn.
 */
export const paths = definePaths({
  back: path("M3 10V5.5A1.5 1.5 0 0 1 4.5 4h4.2l2.3 3h8.5A1.5 1.5 0 0 1 21 8.5V10z"),
  flap: path("M3 10h18v8.5A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5z"),
});
