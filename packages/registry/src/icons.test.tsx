import { createIcon } from "@rehover/runtime";
import { REST_STATE } from "@rehover/schema";
import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { icons } from "../generated/index.js";

/**
 * The registry contract.
 *
 * Every icon gets these checks for free, forever. That is the point: at three
 * icons a human can eyeball the output, and at five hundred nobody will — so
 * the guarantees have to be asserted mechanically or they quietly stop being
 * true.
 *
 * Icon-specific behaviour is asserted separately below, and deliberately
 * sparingly. Pinning down exact keyframe values per icon would make retuning an
 * animation a test-editing exercise, which is how a suite stops being an asset.
 */

afterEach(cleanup);

const entries = Object.entries(icons);

const build = (definition: (typeof icons)[keyof typeof icons]) =>
  createIcon({
    paths: definition.paths,
    animation: definition.animation,
    displayName: definition.metadata.name,
  });

it("has icons to test", () => {
  // A registry that silently emptied would make every test below vacuous.
  expect(entries.length).toBeGreaterThan(0);
});

describe.each(entries)("%s", (_slug, definition) => {
  const Icon = build(definition);

  it("renders on the 24-unit canvas", () => {
    const { container } = render(<Icon />);

    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("renders exactly one path per declared part", () => {
    const { container } = render(<Icon />);

    expect(container.querySelectorAll("path")).toHaveLength(
      Object.keys(definition.paths).length,
    );
  });

  it("paints parts in declaration order", () => {
    const { container } = render(<Icon />);

    const expected = Object.values(definition.paths)
      .sort((a, b) => a.order - b.order)
      .map((part) => part.shape.d);

    expect([...container.querySelectorAll("path")].map((p) => p.getAttribute("d"))).toEqual(
      expected,
    );
  });

  it("is decorative unless labelled", () => {
    const { container } = render(<Icon />);

    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("becomes a labelled image when given a label", () => {
    const { getByRole } = render(<Icon label={definition.metadata.name} />);

    expect(getByRole("img")).toHaveAccessibleName(definition.metadata.name);
  });

  it("gives every animated part an explicit pivot", () => {
    const { container } = render(<Icon />);

    const animated = Object.keys(definition.animation.parts);
    const ordered = Object.entries(definition.paths).sort(
      ([, a], [, b]) => a.order - b.order,
    );

    ordered.forEach(([partId], index) => {
      if (!animated.includes(partId)) return;

      // A part left on the browser default pivots about the centre of the
      // canvas, which is the single most common way animated icons look wrong.
      const element = container.querySelectorAll("path")[index];
      expect(element?.style.transformBox).toMatch(/fill-box|view-box/);
      expect(element?.style.transformOrigin).not.toBe("");
    });
  });

  it("returns to rest from every state it can enter", () => {
    for (const [partId, part] of Object.entries(definition.animation.parts)) {
      const touched = new Set<string>();

      for (const [state, partState] of Object.entries(part.states)) {
        if (state === REST_STATE) continue;
        for (const prop of Object.keys(partState.keyframes)) touched.add(prop);
      }

      // Without a resting value for every property some state animates, a bell
      // that swung on hover would stay tilted forever.
      const rest = part.states[REST_STATE]?.keyframes ?? {};
      expect(Object.keys(rest).sort(), `${partId} rest values`).toEqual(
        [...touched].sort(),
      );
    }
  });

  it("renders the same markup on the server", () => {
    const markup = renderToStaticMarkup(<Icon />);

    // Icons must produce correct static SVG before hydration, or every page
    // using one shifts or flashes on load.
    for (const part of Object.values(definition.paths)) {
      expect(markup).toContain(part.shape.d);
    }
  });
});

describe("Bell", () => {
  const bell = icons.bell;

  it("swings the clapper further than the body, and later", () => {
    const body = bell.animation.parts.body?.states.active;
    const clapper = bell.animation.parts.clapper?.states.active;

    const peak = (value: unknown) => Math.max(...(value as number[]).map(Math.abs));

    expect(peak(clapper?.keyframes.rotate)).toBeGreaterThan(
      peak(body?.keyframes.rotate),
    );
    expect(clapper?.transition.delay).toBeGreaterThan(body?.transition.delay ?? 0);
  });

  it("pivots both parts around the same point on the canvas", () => {
    // The clapper hangs inside the bell. Sharing an absolute pivot is what
    // makes them read as one object rather than two things moving nearby.
    expect(bell.animation.parts.clapper?.origin).toEqual(bell.animation.parts.body?.origin);
    expect(bell.animation.parts.body?.origin.space).toBe("canvas");
  });
});

describe("Heart", () => {
  it("keeps beating while the pointer stays", () => {
    expect(icons.heart.animation.parts.body?.states.active?.transition.repeat).toBe(-1);
  });

  it("rises as it grows", () => {
    const active = icons.heart.animation.parts.body?.states.active;
    const scale = active?.keyframes.scale as number[];
    const lift = active?.keyframes.y as number[];

    // The lift envelope is derived from the scale profile, so the peak of one
    // must land on the peak of the other.
    const biggest = scale.indexOf(Math.max(...scale));
    const highest = lift.indexOf(Math.min(...lift));

    expect(highest).toBe(biggest);
  });
});

describe("Folder", () => {
  it("holds the flap open instead of snapping shut", () => {
    const flap = icons.folder.animation.parts.flap?.states.active;

    // A single value rather than a waypoint array: the flap travels to an
    // angle and stays there for as long as the icon is active.
    expect(Array.isArray(flap?.keyframes.rotate)).toBe(false);
    expect(flap?.transition.ease.type).toBe("spring");
  });

  it("hinges the flap at its own corner", () => {
    expect(icons.folder.animation.parts.flap?.origin).toEqual({
      space: "bbox",
      x: 0,
      y: 1,
    });
  });

  it("settles the back panel after the flap starts moving", () => {
    const back = icons.folder.animation.parts.back?.states.active;

    expect(back?.transition.delay).toBeGreaterThan(0);
  });
});
