import { ICON_VIEWBOX_SIZE, type PathsIr } from "@rehover/schema";

/**
 * Structural checks on SVG path data.
 *
 * The schema only checks that path data is a non-empty string starting with a
 * move command. These are the checks that need an icon's full context to be
 * worth reporting, and they catch the two mistakes that actually happen when
 * importing artwork: paths drawn on the wrong canvas, and path data mangled by
 * a copy-paste.
 */

/** Every valid SVG path command letter. */
const VALID_COMMANDS = new Set("MmZzLlHhVvCcSsQqTtAa".split(""));

/**
 * How far outside the canvas a coordinate may sit.
 *
 * Not zero: bezier control points legitimately fall slightly outside the shape
 * they describe, and stroke geometry is centred on the path so a shape touching
 * the edge has data right at 0 or 24. The bound is wide enough to allow real
 * artwork and tight enough to catch a path drawn at 0-1000.
 */
const COORDINATE_SLACK = 4;

const MIN_COORDINATE = -COORDINATE_SLACK;
const MAX_COORDINATE = ICON_VIEWBOX_SIZE + COORDINATE_SLACK;

/** Matches signed decimals, including scientific notation. */
const NUMBER_PATTERN = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;

export interface GeometryIssue {
  readonly part: string;
  readonly message: string;
}

/** Check one path's data. */
function checkPath(part: string, d: string): GeometryIssue[] {
  const issues: GeometryIssue[] = [];

  for (const char of d) {
    if (/[\d\s,.\-+eE]/.test(char)) continue;

    if (!VALID_COMMANDS.has(char)) {
      issues.push({ part, message: `invalid SVG path command "${char}"` });
      break;
    }
  }

  const numbers = [...d.matchAll(NUMBER_PATTERN)].map((m) => Number(m[0]));

  const outOfBounds = numbers.filter(
    (n) => Number.isFinite(n) && (n < MIN_COORDINATE || n > MAX_COORDINATE),
  );

  if (outOfBounds.length > 0) {
    const sample = outOfBounds.slice(0, 3).join(", ");
    issues.push({
      part,
      message: `coordinates outside the ${ICON_VIEWBOX_SIZE}x${ICON_VIEWBOX_SIZE} canvas (${sample}${
        outOfBounds.length > 3 ? ", ..." : ""
      }) — was this drawn on a different artboard?`,
    });
  }

  return issues;
}

/** Check every path in an icon. */
export function validateGeometry(paths: PathsIr): GeometryIssue[] {
  return Object.entries(paths).flatMap(([part, shape]) =>
    checkPath(part, shape.shape.d),
  );
}
