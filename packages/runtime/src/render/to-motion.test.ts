import type { AnimationIr, PartIr, TransitionIr } from "../types/index.js";
import { describe, expect, it } from "vitest";
import {
  applyReducedMotion,
  toMotionTransition,
  toMotionVariants,
  toTransformStyle,
} from "./to-motion.js";

/**
 * The single place that knows Motion's API. Tested as a pure data transform,
 * with no rendering â€” which is the property that makes a future CSS or Lottie
 * backend a sibling of this file rather than a rewrite.
 */

const transition = (overrides: Partial<TransitionIr> = {}): TransitionIr => ({
  duration: 600,
  delay: 0,
  ease: { type: "cubicBezier", points: [0.4, 0, 0.2, 1] },
  repeat: 0,
  repeatType: "loop",
  ...overrides,
});

describe("toMotionTransition", () => {
  it("converts milliseconds to seconds", () => {
    expect(toMotionTransition(transition({ duration: 620, delay: 80 }))).toMatchObject({
      duration: 0.62,
      delay: 0.08,
    });
  });

  it("omits a zero delay rather than emitting a noisy default", () => {
    expect(toMotionTransition(transition())).not.toHaveProperty("delay");
  });

  it("never passes a duration for a spring", () => {
    const result = toMotionTransition(
      transition({ ease: { type: "spring", stiffness: 320, damping: 22, mass: 1 } }),
    );

    // Passing one would override the physics and defeat the point of the spring.
    expect(result).not.toHaveProperty("duration");
    expect(result).toMatchObject({ type: "spring", stiffness: 320, damping: 22 });
  });

  it("translates an infinite repeat", () => {
    expect(toMotionTransition(transition({ repeat: -1 }))).toMatchObject({
      repeat: Infinity,
      repeatType: "loop",
    });
  });

  it("omits repeat entirely when the animation plays once", () => {
    expect(toMotionTransition(transition())).not.toHaveProperty("repeat");
  });
});

describe("toTransformStyle", () => {
  it("pins a bbox origin to the part's own bounding box", () => {
    const part: PartIr = { origin: { space: "bbox", x: 0.5, y: 0 }, states: {} };

    // `fill-box` is what lets a folder lid hinge at its own corner whatever
    // size the shape is. The origin goes through Motion's own originX/originY
    // because Motion overwrites a raw `transformOrigin`.
    expect(toTransformStyle(part)).toEqual({
      transformBox: "fill-box",
      originX: 0.5,
      originY: 0,
    });
  });

  it("pins a canvas origin to the viewBox", () => {
    const part: PartIr = { origin: { space: "canvas", x: 12, y: 3 }, states: {} };

    // A bell's clapper has to swing around the bell's mount, which is nowhere
    // near the clapper's own bounding box. Only viewBox coordinates can say so.
    expect(toTransformStyle(part)).toEqual({
      transformBox: "view-box",
      originX: "12px",
      originY: "3px",
    });
  });
});

describe("toMotionVariants", () => {
  it("builds one variant per state with its transition attached", () => {
    const part: PartIr = {
      origin: { space: "bbox", x: 0.5, y: 0.5 },
      states: {
        rest: { keyframes: { rotate: 0 }, transition: transition({ duration: 260 }) },
        active: { keyframes: { rotate: [0, 12, 0] }, transition: transition() },
      },
    };

    const variants = toMotionVariants(part);

    expect(Object.keys(variants)).toEqual(["rest", "active"]);
    expect(variants.active).toMatchObject({ rotate: [0, 12, 0] });
  });
});

describe("applyReducedMotion", () => {
  const ir: AnimationIr = {
    version: 1,
    trigger: "hover",
    initialState: "rest",
    reducedMotion: "static",
    states: ["rest", "active"],
    parts: {
      body: {
        origin: { space: "bbox", x: 0.5, y: 0 },
        states: {
          rest: { keyframes: { rotate: 0 }, transition: transition() },
          active: {
            keyframes: { rotate: [0, 12, -7.2, 0] },
            transition: transition({ delay: 80, repeat: -1 }),
          },
        },
      },
    },
  };

  it("`static` keeps the destination but removes the journey", () => {
    const reduced = applyReducedMotion(ir, "static");
    const active = reduced.parts.body?.states.active;

    // Multi-waypoint values collapse to where they would have ended up.
    expect(active?.keyframes.rotate).toBe(0);
    expect(active?.transition).toMatchObject({ duration: 0, delay: 0, repeat: 0 });
  });

  it("`opacity` replaces all motion with a brief dip", () => {
    const reduced = applyReducedMotion(ir, "opacity");

    expect(reduced.parts.body?.states.active?.keyframes).toEqual({ opacity: 0.6 });
    expect(reduced.parts.body?.states.rest?.keyframes).toEqual({ opacity: 1 });
  });

  it("`none` leaves the IR alone, because the state machine handles it", () => {
    expect(applyReducedMotion(ir, "none")).toBe(ir);
  });

  it("preserves each part's origin", () => {
    expect(applyReducedMotion(ir, "static").parts.body?.origin).toEqual({ space: "bbox", x: 0.5, y: 0 });
  });
});
