import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { compileAnimation } from "../compile.js";
import { swing } from "../gestures.js";
import { definePaths, path } from "../paths.js";
import { createIcon } from "./create-icon.js";

/**
 * The compiler is tested as data; this is the other half — proving the factory
 * turns that data into correct, accessible SVG. Every icon in the library is
 * one call to `createIcon`, so what holds here holds for all of them.
 */

afterEach(cleanup);

const paths = definePaths({
  body: path("M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"),
  clapper: path("M10.3 21a1.94 1.94 0 0 0 3.4 0"),
});

const animation = compileAnimation(
  { states: { rest: {}, active: { body: swing({ angle: 12, origin: "top" }) } } },
  paths.ids,
);

const Bell = createIcon({ paths: paths.ir, animation, displayName: "Bell" });

const getSvg = (container: HTMLElement): SVGSVGElement => {
  const svg = container.querySelector("svg");
  if (svg === null) throw new Error("no svg rendered");
  return svg;
};

describe("createIcon", () => {
  it("renders on the 24-unit canvas", () => {
    const { container } = render(<Bell />);

    expect(getSvg(container).getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("renders one path per declared part, in paint order", () => {
    const { container } = render(<Bell />);

    const rendered = [...container.querySelectorAll("path")].map((p) => p.getAttribute("d"));

    expect(rendered).toEqual([
      "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9",
      "M10.3 21a1.94 1.94 0 0 0 3.4 0",
    ]);
  });

  it("pivots an animated part from its own bounding box", () => {
    const { container } = render(<Bell />);

    const body = container.querySelector("path");

    // Without `fill-box` the bell would rotate about the centre of the canvas
    // rather than its mount, which is the difference between a swing and a spin.
    expect(body?.style.transformBox).toBe("fill-box");
    // Motion resolves originX/originY into the real transform-origin, emitting
    // a third (z) component alongside them.
    expect(body?.style.transformOrigin).toMatch(/^50% 0%/);
  });

  it("is decorative by default", () => {
    const { container } = render(<Bell />);

    // Most icons sit beside text that already says what they mean, so hiding
    // them from assistive technology is the correct default rather than a
    // shortcut.
    expect(getSvg(container).getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("title")).toBeNull();
  });

  it("becomes a labelled image when given a label", () => {
    render(<Bell label="Notifications" />);

    const svg = screen.getByRole("img");
    expect(svg).toHaveAccessibleName("Notifications");
  });

  it("scales without changing the stroke ratio", () => {
    const { container } = render(<Bell size={48} />);
    const svg = getSvg(container);

    expect(svg.getAttribute("width")).toBe("48");
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("stroke-width")).toBe("2");
  });

  it("accepts a stroke width override", () => {
    const { container } = render(<Bell strokeWidth={1.5} />);

    expect(getSvg(container).getAttribute("stroke-width")).toBe("1.5");
  });

  it("passes through arbitrary svg props", () => {
    const { container } = render(<Bell className="text-blue-500" data-testid="bell" />);

    expect(getSvg(container)).toHaveClass("text-blue-500");
  });

  it("exposes the element through a ref", () => {
    let captured: SVGSVGElement | null = null;

    render(<Bell ref={(node) => void (captured = node)} />);

    expect(captured).not.toBeNull();
  });

  it("carries a display name for React DevTools", () => {
    expect(Bell.displayName).toBe("Bell");
  });

  it("renders identically on the server", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");

    // Icons must produce correct static SVG before hydration, or every page
    // using one would flash or shift on load.
    const markup = renderToStaticMarkup(<Bell label="Notifications" />);

    expect(markup).toContain('viewBox="0 0 24 24"');
    expect(markup).toContain("<title");
    expect(markup).toContain("M10.3 21a1.94 1.94 0 0 0 3.4 0");
  });
});
