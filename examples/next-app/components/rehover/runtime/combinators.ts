// @rehover runtime/combinators.ts v0.1.0 3f15d45f3a258774c84242892df70cd00be243ff5d8b6803d0ec0332fe4f925d
import type { StateGestures } from "./compile";
import type { Gesture } from "./gestures";
import { gestureDuration, withDelay } from "./timing";

/**
 * Ordering helpers.
 *
 * The IR has no notion of sequence — every part animates in parallel and
 * ordering is expressed purely as delays. That keeps the renderer trivial and
 * removes a whole category of ambiguity, but authors genuinely do think "the
 * lid opens, *then* the folder settles". These combinators bridge the two: they
 * compute delays at authoring time so the IR never has to.
 *
 * The arithmetic uses each gesture's nominal duration, so a spring contributes
 * its assumed settling time rather than a real one. When exact overlap matters,
 * set `delay` by hand.
 */

/**
 * Play gestures one after another, in declaration order.
 *
 * ```ts
 * active: sequence({
 *   lid:  swing({ angle: -24, origin: "bottomLeft", hold: true }),
 *   body: shift({ y: 0.5 }),   // starts once the lid has settled
 * })
 * ```
 *
 * @param gestures Parts in the order they should play.
 * @param options.gap Milliseconds of breathing room between steps. Defaults
 *   to 0. A small negative value overlaps them, which usually reads better
 *   than a hard handoff.
 */
export function sequence<K extends string>(
  gestures: StateGestures<K>,
  options: { gap?: number } = {},
): StateGestures<K> {
  const gap = options.gap ?? 0;
  const result: Record<string, Gesture> = {};
  let cursor = 0;

  for (const [partId, gesture] of Object.entries(gestures) as [
    string,
    Gesture | undefined,
  ][]) {
    if (gesture === undefined) continue;

    result[partId] = withDelay(gesture, cursor);
    cursor = Math.max(0, cursor + gestureDuration(gesture) + gap);
  }

  return result as StateGestures<K>;
}

/**
 * Start each gesture a fixed interval after the previous one.
 *
 * Unlike `sequence`, gestures overlap: this is a cascade, not a queue. It is
 * what you want for a part-by-part reveal where the whole thing should still
 * feel like one motion.
 *
 * ```ts
 * active: stagger(
 *   { bar1: draw(), bar2: draw(), bar3: draw() },
 *   { each: 60 },
 * )
 * ```
 */
export function stagger<K extends string>(
  gestures: StateGestures<K>,
  options: { each: number; from?: number } = { each: 60 },
): StateGestures<K> {
  const { each, from = 0 } = options;
  const result: Record<string, Gesture> = {};

  Object.entries(gestures).forEach(([partId, gesture], index) => {
    if (gesture === undefined) return;
    result[partId] = withDelay(gesture as Gesture, from + index * each);
  });

  return result as StateGestures<K>;
}
