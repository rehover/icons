import { describe, expect, it } from "vitest";
import { sequence, stagger } from "./combinators.js";
import { compileAnimation } from "./compile.js";
import { shift, swing } from "./gestures.js";

/**
 * These helpers exist to keep ordering out of the IR. The tests below therefore
 * assert on the delays they produce, since delays are the only thing the IR
 * knows about ordering.
 */

const PARTS = ["body", "clapper", "lid"] as const;

describe("sequence", () => {
  it("starts each gesture after the previous one finishes", () => {
    const ir = compileAnimation(
      {
        states: {
          rest: {},
          active: sequence({
            body: shift({ y: 1, duration: 200 }),
            clapper: shift({ y: 1, duration: 300 }),
            lid: shift({ y: 1, duration: 100 }),
          }),
        },
      },
      PARTS,
    );

    expect(ir.parts.body?.states.active?.transition.delay).toBe(0);
    expect(ir.parts.clapper?.states.active?.transition.delay).toBe(200);
    expect(ir.parts.lid?.states.active?.transition.delay).toBe(500);
  });

  it("adds a gap between steps", () => {
    const ir = compileAnimation(
      {
        states: {
          rest: {},
          active: sequence(
            { body: shift({ y: 1, duration: 200 }), clapper: shift({ y: 1 }) },
            { gap: 50 },
          ),
        },
      },
      PARTS,
    );

    expect(ir.parts.clapper?.states.active?.transition.delay).toBe(250);
  });

  it("preserves a delay the author set on a gesture", () => {
    const ir = compileAnimation(
      {
        states: {
          rest: {},
          active: sequence({
            body: shift({ y: 1, duration: 200, delay: 30 }),
            clapper: shift({ y: 1 }),
          }),
        },
      },
      PARTS,
    );

    // The author's delay is additive, not overwritten.
    expect(ir.parts.body?.states.active?.transition.delay).toBe(30);
  });

  it("uses a spring's nominal settling time for its arithmetic", () => {
    const ir = compileAnimation(
      {
        states: {
          rest: {},
          active: sequence({
            body: swing({ angle: 10, hold: true }),
            clapper: shift({ y: 1 }),
          }),
        },
      },
      PARTS,
    );

    // A spring has no real duration; SPRING_NOMINAL_MS stands in so sequencing
    // still has a number to work with.
    expect(ir.parts.clapper?.states.active?.transition.delay).toBe(500);
  });
});

describe("stagger", () => {
  it("cascades starts by a fixed interval, overlapping the gestures", () => {
    const ir = compileAnimation(
      {
        states: {
          rest: {},
          active: stagger(
            { body: shift({ y: 1 }), clapper: shift({ y: 1 }), lid: shift({ y: 1 }) },
            { each: 60 },
          ),
        },
      },
      PARTS,
    );

    expect(ir.parts.body?.states.active?.transition.delay).toBe(0);
    expect(ir.parts.clapper?.states.active?.transition.delay).toBe(60);
    expect(ir.parts.lid?.states.active?.transition.delay).toBe(120);
  });

  it("offsets the whole cascade with `from`", () => {
    const ir = compileAnimation(
      {
        states: {
          rest: {},
          active: stagger({ body: shift({ y: 1 }), clapper: shift({ y: 1 }) }, {
            each: 40,
            from: 100,
          }),
        },
      },
      PARTS,
    );

    expect(ir.parts.body?.states.active?.transition.delay).toBe(100);
    expect(ir.parts.clapper?.states.active?.transition.delay).toBe(140);
  });
});
