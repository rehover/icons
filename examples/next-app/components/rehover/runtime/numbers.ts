// @rehover runtime/numbers.ts v0.1.0 6f34838b4c13ec546db3bd83e969213bef7c2dc728b39cfd7e9d172cd1a57a68
/**
 * Precision used for every computed keyframe value.
 *
 * Four decimals is far below the threshold of visible difference for a 24-unit
 * canvas, and it keeps the IR clean. That second part is not cosmetic: the
 * compiled IR is committed to the repository as part of the registry, so
 * `0.6 * 12` yielding `-7.199999999999999` would put float noise into the diff
 * of every icon that happened to recompile, and make real changes hard to spot.
 */
const PRECISION = 4;

/** Round a computed value to the IR's precision. */
export function round(value: number): number {
  return Number(value.toFixed(PRECISION));
}
