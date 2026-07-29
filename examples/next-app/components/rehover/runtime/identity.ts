// @rehover runtime/identity.ts v0.1.0 c823fd8461b539239780625a782a7535f2ccf2533b42eea7e680012b2d2fc038
import type { AnimatableProp } from "./types/index";

/**
 * The value each animatable property holds when nothing is happening.
 *
 * These do more work than they look like they do. The compiler uses them to
 * synthesise the `rest` state automatically: for every property any state
 * animates, `rest` gets the identity value, so an icon always knows how to come
 * back. Without that, a bell that swung on hover would stay tilted forever,
 * because Motion has nothing to return to.
 *
 * `pathLength` resting at 1 means "fully drawn" â€” an icon at rest should look
 * like a normal icon. An author who wants an undrawn resting state declares it
 * explicitly.
 */
export const IDENTITY_VALUES = {
  x: 0,
  y: 0,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  rotate: 0,
  opacity: 1,
  pathLength: 1,
} as const satisfies Record<AnimatableProp, number>;

/** The resting value for a property. */
export function identityOf(prop: AnimatableProp): number {
  return IDENTITY_VALUES[prop];
}

/**
 * Scale a value's *deviation* from rest.
 *
 * Used by `follow`'s `gain`. Multiplying raw values would be wrong for
 * properties whose rest value is not zero: scaling `[1, 1.2]` by 1.35 should
 * give `[1, 1.27]`, not `[1.35, 1.62]`.
 */
export function scaleDeviation(
  prop: AnimatableProp,
  value: number,
  gain: number,
): number {
  const base = identityOf(prop);
  return base + (value - base) * gain;
}
