import { REST_STATE } from "./types/index.js";
import { describe, expect, it } from "vitest";
import { type AnimationSpec, compileAnimation } from "./compile.js";
import { RehoverCompileError } from "./errors.js";
import { fade, follow, keyframes, pulse, shift, swing } from "./gestures.js";
import { at } from "./types/index.js";

/**
 * The compiler is the piece most worth testing exhaustively: it is pure, it is
 * where every authoring mistake should be caught, and every icon in the library
 * passes through it. These tests assert on the IR directly rather than on
 * rendered output, which is exactly the property the IR was introduced for.
 */

const PARTS = ["body", "clapper", "lid"] as const;

const compile = (spec: AnimationSpec) => compileAnimation(spec, PARTS);

describe("swing", () => {
  it("produces damped oscillation waypoints that start and end at rest", () => {
    const ir = compile({
      states: { rest: {}, active: { body: swing({ angle: 12, cycles: 2 }) } },
    });

    // Each half swing keeps 0.6 of the previous amplitude, alternating sign.
    expect(ir.parts.body?.states.active?.keyframes.rotate).toEqual([
      0, 12, -7.2, 4.32, -2.592, 0,
    ]);
  });

  it("honours cycles and decay", () => {
    const ir = compile({
      states: {
        rest: {},
        active: { body: swing({ angle: 10, cycles: 1, decay: 0.5 }) },
      },
    });

    expect(ir.parts.body?.states.active?.keyframes.rotate).toEqual([0, 10, -5, 0]);
  });

  it("holds at the target angle instead of swinging back when `hold` is set", () => {
    const ir = compile({
      states: { rest: {}, active: { lid: swing({ angle: -24, hold: true }) } },
    });

    const active = ir.parts.lid?.states.active;
    expect(active?.keyframes.rotate).toBe(-24);
    // A held position settles, which is what a spring is for.
    expect(active?.transition.ease.type).toBe("spring");
  });

  it("rejects a non-integer or zero cycle count", () => {
    expect(() =>
      compile({ states: { rest: {}, active: { body: swing({ angle: 12, cycles: 0 }) } } }),
    ).toThrow(RehoverCompileError);
  });

  it("rejects a decay outside (0, 1]", () => {
    expect(() =>
      compile({
        states: { rest: {}, active: { body: swing({ angle: 12, decay: 1.4 }) } },
      }),
    ).toThrow(/decay/);
  });
});

describe("rest synthesis", () => {
  it("fills rest with identity values for every property another state touches", () => {
    const ir = compile({
      states: {
        rest: {},
        active: { body: swing({ angle: 12 }), clapper: pulse({ scale: [1, 1.2, 1] }) },
      },
    });

    // Without this, a bell that swung on hover would stay tilted forever:
    // Motion has nothing to animate back to.
    expect(ir.parts.body?.states.rest?.keyframes).toEqual({ rotate: 0 });
    expect(ir.parts.clapper?.states.rest?.keyframes).toEqual({ scale: 1 });
  });

  it("does not overwrite a rest value the author declared", () => {
    const ir = compile({
      states: {
        rest: { body: keyframes({ rotate: 3 }) },
        active: { body: swing({ angle: 12 }) },
      },
    });

    expect(ir.parts.body?.states.rest?.keyframes.rotate).toBe(3);
  });

  it("fills only the gaps when a rest gesture covers some properties", () => {
    const ir = compile({
      states: {
        rest: { body: keyframes({ opacity: 0.5 }) },
        active: { body: keyframes({ opacity: 1, rotate: 20 }) },
      },
    });

    expect(ir.parts.body?.states.rest?.keyframes).toEqual({ opacity: 0.5, rotate: 0 });
  });
});

describe("follow", () => {
  it("offsets the followed part's motion by the lag", () => {
    const ir = compile({
      states: {
        rest: {},
        active: {
          body: swing({ angle: 12, delay: 20 }),
          clapper: follow("body", { lag: 80 }),
        },
      },
    });

    // Lag is measured from when the followed part started, not from zero.
    expect(ir.parts.clapper?.states.active?.transition.delay).toBe(100);
  });

  it("scales deviation from rest rather than raw values", () => {
    const ir = compile({
      states: {
        rest: {},
        active: {
          body: pulse({ scale: [1, 1.2, 1] }),
          clapper: follow("body", { lag: 40, gain: 1.5 }),
        },
      },
    });

    // 1.2 grows to 1.3, not to 1.8 â€” scale rests at 1, not 0. Multiplying raw
    // values here would make every followed pulse explode.
    expect(ir.parts.clapper?.states.active?.keyframes.scale).toEqual([1, 1.3, 1]);
  });

  it("inherits the followed part's easing and duration", () => {
    const ir = compile({
      states: {
        rest: {},
        active: {
          body: swing({ angle: 12, duration: 900 }),
          clapper: follow("body", { lag: 50 }),
        },
      },
    });

    expect(ir.parts.clapper?.states.active?.transition.duration).toBe(900);
  });

  it("resolves a follow that references another follow", () => {
    const ir = compile({
      states: {
        rest: {},
        active: {
          body: swing({ angle: 10, cycles: 1, decay: 0.5 }),
          clapper: follow("body", { lag: 50 }),
          lid: follow("clapper", { lag: 50 }),
        },
      },
    });

    expect(ir.parts.lid?.states.active?.transition.delay).toBe(100);
  });

  it("rejects a reference to a part that does not move in this state", () => {
    expect(() =>
      compile({ states: { rest: {}, active: { clapper: follow("body", { lag: 80 }) } } }),
    ).toThrow(/does not move in this state/);
  });

  it("rejects a follow cycle", () => {
    expect(() =>
      compile({
        states: {
          rest: {},
          active: {
            body: follow("clapper", { lag: 10 }),
            clapper: follow("body", { lag: 10 }),
          },
        },
      }),
    ).toThrow(/cycle/);
  });
});

describe("pulse", () => {
  it("derives a lift envelope that peaks where the scale peaks", () => {
    const ir = compile({
      states: {
        rest: {},
        active: { body: pulse({ scale: [1, 1.2, 0.9, 1], lift: -2 }) },
      },
    });

    // Deviations are [0, .2, -.1, 0]; peak magnitude .2; lift scales to match,
    // so the icon is highest exactly when it is largest.
    expect(ir.parts.body?.states.active?.keyframes.y).toEqual([0, -2, 1, 0]);
  });

  it("omits lift entirely when not asked for", () => {
    const ir = compile({
      states: { rest: {}, active: { body: pulse({ scale: [1, 1.2, 1] }) } },
    });

    expect(ir.parts.body?.states.active?.keyframes.y).toBeUndefined();
  });
});

describe("part and origin validation", () => {
  it("rejects animating a part that paths.ts does not declare", () => {
    expect(() =>
      compile({ states: { rest: {}, active: { handle: swing({ angle: 5 }) } } }),
    ).toThrow(/not declared in paths\.ts/);
  });

  it("rejects a part declaring different origins in different states", () => {
    expect(() =>
      compile({
        states: {
          rest: {},
          active: { body: swing({ angle: 12, origin: "top" }) },
          loading: { body: swing({ angle: 4, origin: "bottom" }) },
        },
      }),
    ).toThrow(/pivots from one point/);
  });

  it("defaults a part's origin to its centre", () => {
    const ir = compile({
      states: { rest: {}, active: { body: swing({ angle: 12 }) } },
    });

    expect(ir.parts.body?.origin).toEqual({ space: "bbox", x: 0.5, y: 0.5 });
  });

  it("resolves a named origin to normalised bounding-box coordinates", () => {
    const ir = compile({
      states: { rest: {}, active: { lid: swing({ angle: -24, origin: "bottomLeft" }) } },
    });

    expect(ir.parts.lid?.origin).toEqual({ space: "bbox", x: 0, y: 1 });
  });

  it("carries a canvas origin through to the IR", () => {
    const ir = compile({
      states: { rest: {}, active: { body: swing({ angle: 12, origin: at(12, 3) }) } },
    });

    expect(ir.parts.body?.origin).toEqual({ space: "canvas", x: 12, y: 3 });
  });

  it("rejects the same part pivoting in different spaces across states", () => {
    expect(() =>
      compile({
        states: {
          rest: {},
          active: { body: swing({ angle: 12, origin: "top" }) },
          loading: { body: swing({ angle: 4, origin: at(12, 3) }) },
        },
      }),
    ).toThrow(/pivots from one point/);
  });

  it("propagates a canvas origin to a part that follows it", () => {
    const ir = compile({
      states: {
        rest: {},
        active: {
          body: swing({ angle: 12, origin: at(12, 3) }),
          clapper: follow("body", { lag: 80 }),
        },
      },
    });

    // The follower must share the pivot, or the two parts stop reading as one
    // rigid body — which is the entire point of a clapper hanging in a bell.
    expect(ir.parts.clapper?.origin).toEqual({ space: "canvas", x: 12, y: 3 });
  });
});

describe("spec-level rules", () => {
  it("defaults trigger, reduced motion and initial state", () => {
    const ir = compile({
      states: { rest: {}, active: { body: swing({ angle: 12 }) } },
    });

    expect(ir.trigger).toBe("hover");
    expect(ir.reducedMotion).toBe("static");
    expect(ir.initialState).toBe(REST_STATE);
  });

  it("translates `whileActive` repeat into an infinite loop", () => {
    const ir = compile({
      states: {
        rest: {},
        active: { body: pulse({ scale: [1, 1.2, 1], repeat: "whileActive" }) },
      },
    });

    expect(ir.parts.body?.states.active?.transition.repeat).toBe(-1);
  });

  it("rejects an icon where nothing moves outside rest", () => {
    expect(() => compile({ states: { rest: {}, active: {} } })).toThrow(
      /no motion|No part animates/,
    );
  });

  it("rejects an initial state that was never declared", () => {
    expect(() =>
      compile({
        initialState: "idle",
        states: { rest: {}, active: { body: swing({ angle: 12 }) } },
      }),
    ).toThrow();
  });

  it("rejects a shift with neither axis", () => {
    expect(() => compile({ states: { rest: {}, active: { body: shift({}) } } })).toThrow(
      /at least one of/,
    );
  });

  it("reports the state and part that caused a failure", () => {
    expect(() =>
      compile({ states: { rest: {}, active: { body: swing({ angle: 1, cycles: -1 }) } } }),
    ).toThrow(/state "active", part "body"/);
  });
});

describe("multi-state icons", () => {
  it("keeps states independent and returns them in author order", () => {
    const ir = compile({
      states: {
        rest: {},
        active: { body: swing({ angle: 12 }) },
        loading: { body: fade({ to: 0.4, repeat: "whileActive" }) },
      },
    });

    expect(ir.states).toEqual(["rest", "active", "loading"]);
    expect(ir.parts.body?.states.loading?.keyframes.opacity).toBe(0.4);
    // Rest must be able to return from both states' properties.
    expect(ir.parts.body?.states.rest?.keyframes).toEqual({ rotate: 0, opacity: 1 });
  });
});
