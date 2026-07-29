// @rehover runtime/render/to-motion.ts v0.1.0 07c8e19b44cbb26eabab9c4325e06b83cb8bd4ac33c90004cfc0700e3b59d7e3
import type {
  AnimationIr,
  Ease,
  PartIr,
  ReducedMotionStrategy,
  TransitionIr,
} from "../types/index";
import { REST_STATE } from "../types/index";
import type { Transition, Variants } from "motion/react";

/**
 * IR -> Motion.
 *
 * The only module in the project that knows Motion's API shape. Everything
 * upstream deals in the IR, which means swapping in a CSS or Lottie backend
 * later is a matter of writing a sibling to this file rather than touching a
 * single icon.
 *
 * These are pure functions over plain data so they can be unit tested without
 * rendering anything.
 */

/** Milliseconds in the IR, seconds in Motion. Converted at exactly one place. */
const msToSeconds = (ms: number): number => ms / 1000;

/** Translate an IR easing curve into Motion's equivalent. */
function toMotionEase(ease: Ease): Transition {
  switch (ease.type) {
    case "linear":
      return { ease: "linear" };
    case "cubicBezier":
      return { ease: [...ease.points] };
    case "spring":
      return {
        type: "spring",
        stiffness: ease.stiffness,
        damping: ease.damping,
        mass: ease.mass,
      };
  }
}

/** Translate an IR transition into a Motion transition. */
export function toMotionTransition(transition: TransitionIr): Transition {
  const eased = toMotionEase(transition.ease);
  const isSpring = transition.ease.type === "spring";

  return {
    ...eased,
    // A spring's duration is emergent. The IR carries a nominal one purely so
    // `sequence()` has an number to work with; passing it to Motion would
    // override the physics and defeat the point of choosing a spring.
    ...(isSpring ? {} : { duration: msToSeconds(transition.duration) }),
    ...(transition.delay > 0 ? { delay: msToSeconds(transition.delay) } : {}),
    ...(transition.repeat !== 0
      ? {
          repeat: transition.repeat === -1 ? Infinity : transition.repeat,
          repeatType: transition.repeatType,
        }
      : {}),
    ...(transition.times === undefined ? {} : { times: [...transition.times] }),
  };
}

/** Build the Motion variants for a single part. */
export function toMotionVariants(part: PartIr): Variants {
  const variants: Variants = {};

  for (const [stateName, state] of Object.entries(part.states)) {
    variants[stateName] = {
      ...state.keyframes,
      transition: toMotionTransition(state.transition),
    };
  }

  return variants;
}

/**
 * The style needed for a part's transforms to pivot correctly.
 *
 * `transform-box: fill-box` re-bases the origin onto the element's own bounding
 * box rather than the SVG viewport. It is the reason a bell can swing from its
 * mount and a folder lid from its hinge, instead of every part rotating about
 * the centre of the 24x24 canvas.
 *
 * The origin is handed over as Motion's `originX`/`originY` rather than as a
 * raw `transformOrigin`. Motion owns `transform-origin` on the elements it
 * animates and rewrites it to its own default of 50% 50%, so a plain CSS value
 * is silently discarded â€” the icon renders, nothing errors, and every pivot is
 * just quietly wrong.
 */
export function toTransformStyle(part: PartIr): {
  transformBox: "fill-box" | "view-box";
  originX: number | string;
  originY: number | string;
} {
  // Canvas origins are absolute points in the 24-unit viewBox, so the transform
  // box has to be the viewport rather than the element — that is the whole
  // reason the space is tracked. Motion passes string origins through as CSS
  // lengths and treats bare numbers as fractions, which lines up exactly with
  // the two cases here.
  return part.origin.space === "canvas"
    ? {
        transformBox: "view-box",
        originX: `${part.origin.x}px`,
        originY: `${part.origin.y}px`,
      }
    : {
        transformBox: "fill-box",
        originX: part.origin.x,
        originY: part.origin.y,
      };
}

/** How long a reduced-motion acknowledgement lasts. Short and unobtrusive. */
const REDUCED_FADE_MS = 150;

/** The opacity a part dips to under the `opacity` reduced-motion strategy. */
const REDUCED_FADE_OPACITY = 0.6;

/**
 * Rewrite an animation for a user who has asked for reduced motion.
 *
 * Applied centrally rather than per icon, so the behaviour is identical across
 * a project and cannot be forgotten by an icon author. Returns the IR unchanged
 * when no adaptation is needed.
 *
 * `none` is handled by the state machine instead â€” there is no point animating
 * to a state the icon will never enter.
 */
export function applyReducedMotion(
  ir: AnimationIr,
  strategy: ReducedMotionStrategy,
): AnimationIr {
  if (strategy === "none") return ir;

  const parts: AnimationIr["parts"] = {};

  for (const [partId, part] of Object.entries(ir.parts)) {
    const states: PartIr["states"] = {};

    for (const [stateName, state] of Object.entries(part.states)) {
      if (strategy === "static") {
        // Keep the destination, drop the journey. Multi-waypoint values
        // collapse to their final value so the icon lands where it would have.
        const keyframes = Object.fromEntries(
          Object.entries(state.keyframes).map(([prop, value]) => [
            prop,
            Array.isArray(value) ? (value[value.length - 1] ?? value[0]) : value,
          ]),
        ) as PartIr["states"][string]["keyframes"];

        states[stateName] = {
          keyframes,
          transition: { ...state.transition, duration: 0, delay: 0, repeat: 0 },
        };
        continue;
      }

      // `opacity`: replace every property with a brief dip, so the interaction
      // is still acknowledged without anything moving.
      states[stateName] = {
        keyframes: {
          opacity: stateName === REST_STATE ? 1 : REDUCED_FADE_OPACITY,
        },
        transition: {
          duration: REDUCED_FADE_MS,
          delay: 0,
          ease: { type: "cubicBezier", points: [0.4, 0, 0.2, 1] },
          repeat: 0,
          repeatType: "loop",
        },
      };
    }

    parts[partId] = { origin: part.origin, states };
  }

  return { ...ir, parts };
}
