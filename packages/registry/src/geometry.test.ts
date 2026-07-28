import type { PathsIr } from "@rehover/schema";
import { describe, expect, it } from "vitest";
import { validateGeometry } from "./geometry.js";

/**
 * The bounds check has to walk the path, not scan it for numbers.
 *
 * The scanning version rejected the first two real icons written against it,
 * because `h-15` and `a5 5 0 0 1 7.1 -7` contain negative numbers that are
 * deltas, not coordinates. These tests pin the distinction down.
 */

const parts = (d: string): PathsIr => ({
  body: { shape: { kind: "path", d }, filled: false, order: 0 },
});

const check = (d: string) => validateGeometry(parts(d));

describe("validateGeometry", () => {
  it("accepts a path drawn on the canvas", () => {
    expect(check("M3 10h18v8.5A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5z")).toEqual(
      [],
    );
  });

  it("accepts large negative relative deltas", () => {
    // `h-15` moves fifteen units left from x=18. It is not a coordinate at -15.
    expect(check("M18 10h-15v5h15z")).toEqual([]);
  });

  it("accepts negative deltas inside an arc", () => {
    expect(check("M12 20.5 3.9 12.4a5 5 0 0 1 7.1-7l1 1 1-1a5 5 0 0 1 7.1 7z")).toEqual(
      [],
    );
  });

  it("resolves implicit line-tos after a moveto", () => {
    // The second coordinate pair is an implicit L, and the current point must
    // track it or every later relative command is measured from the wrong place.
    expect(check("M2 2 60 60z")).toHaveLength(1);
  });

  it("rejects a path drawn on a larger artboard", () => {
    const issues = check("M0 0h512v512H0z");

    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/different artboard/);
  });

  it("tracks the current point through relative commands", () => {
    // Each step is a legal +10, but they accumulate past the canvas.
    const issues = check("M2 2l10 0l10 0l10 0");

    expect(issues).toHaveLength(1);
  });

  it("returns the closepoint to the start of the subpath", () => {
    expect(check("M4 4h16v16h-16z")).toEqual([]);
  });

  it("reports unparseable path data rather than guessing", () => {
    expect(check("M4 4 QQQ nonsense")[0]?.message).toMatch(/could not be parsed/);
  });
});
