import { REST_STATE } from "@rehover/schema";
import type { AnimationIr } from "@rehover/schema";

/**
 * The state a trigger engages, mirroring what the runtime does internally.
 *
 * Needed because the site drives icons in `controlled` mode almost everywhere:
 * hovering a card should play the icon even when the pointer is over the card's
 * padding rather than the glyph itself, and that only works if the container
 * owns the state. The decoupling of trigger from animation is what makes this a
 * prop rather than a fork of the runtime.
 */
export function activeStateOf(animation: AnimationIr): string {
  return animation.states.find((state) => state !== REST_STATE) ?? REST_STATE;
}

/** Longest a single state takes to play, in milliseconds. */
export function durationOf(animation: AnimationIr, state: string): number {
  const timings = Object.values(animation.parts)
    .map((part) => part.states[state]?.transition)
    .filter((transition) => transition !== undefined);

  if (timings.length === 0) return 0;

  return Math.max(...timings.map((t) => t.delay + t.duration));
}

/** Human-readable summary of an easing curve, for the animation inspector. */
export function describeEase(ease: AnimationIr["parts"][string]["states"][string]["transition"]["ease"]): string {
  switch (ease.type) {
    case "linear":
      return "linear";
    case "cubicBezier":
      return `cubic-bezier(${ease.points.join(", ")})`;
    case "spring":
      return `spring · stiffness ${ease.stiffness} · damping ${ease.damping}`;
  }
}
