// @rehover runtime/define-animation.ts v0.1.0 f91aa025ca74d64c8ae63d922477550692f28df9ccea0093c4631cd7466bfc59
import type { AnimationIr } from "./types/index";
import { type AnimationSpec, compileAnimation } from "./compile";
import type { Paths } from "./paths";

/**
 * Declare an icon's animation.
 *
 * The first argument is the icon's own `paths`, and it is not decoration: it
 * makes the spec generic over the declared part ids, so
 *
 * ```ts
 * defineAnimation(paths, {
 *   states: { rest: {}, active: { clappr: swing({ angle: 12 }) } },
 * })
 * ```
 *
 * fails to compile on the typo rather than producing an icon whose clapper
 * silently never moves. That guarantee is worth the slightly unusual signature:
 * a part that does not animate is invisible in review, and invisible bugs are
 * the ones that survive to five hundred icons.
 *
 * The spec is compiled eagerly. An icon with an invalid animation throws at
 * module load, in this repo, during `pnpm generate` â€” never in a user's app.
 */
export function defineAnimation<K extends string>(
  paths: Paths<K>,
  spec: AnimationSpec<K>,
): AnimationIr {
  return compileAnimation(spec as AnimationSpec, paths.ids);
}
