import { ICON_VIEWBOX_SIZE, type PathsIr } from "@rehover/schema";

/**
 * Structural checks on SVG path data.
 *
 * The schema only checks that path data is a non-empty string starting with a
 * move command. These are the checks that need an icon's full context to be
 * worth reporting, and they catch the mistake that actually happens when
 * importing artwork: paths drawn on the wrong canvas.
 *
 * Doing that means genuinely walking the path. An earlier version of this file
 * scanned for numbers and compared them to the canvas bounds, which is wrong
 * the moment a path uses relative commands — `h-15` is a perfectly valid move
 * fifteen units left, not a coordinate at -15. It rejected the first two real
 * icons written against it.
 */

/** Parameters consumed by each command, and whether coordinates are relative. */
const COMMANDS: Record<string, { params: number; relative: boolean }> = {
  M: { params: 2, relative: false },
  m: { params: 2, relative: true },
  L: { params: 2, relative: false },
  l: { params: 2, relative: true },
  H: { params: 1, relative: false },
  h: { params: 1, relative: true },
  V: { params: 1, relative: false },
  v: { params: 1, relative: true },
  C: { params: 6, relative: false },
  c: { params: 6, relative: true },
  S: { params: 4, relative: false },
  s: { params: 4, relative: true },
  Q: { params: 4, relative: false },
  q: { params: 4, relative: true },
  T: { params: 2, relative: false },
  t: { params: 2, relative: true },
  A: { params: 7, relative: false },
  a: { params: 7, relative: true },
  Z: { params: 0, relative: false },
  z: { params: 0, relative: true },
};

/**
 * How far outside the canvas an on-path point may sit.
 *
 * Not zero: stroke geometry is centred on the path, so a shape touching the
 * edge legitimately has data right at 0 or 24. The bound is wide enough for
 * real artwork and tight enough to catch something drawn at 0-1000.
 *
 * Only on-path endpoints are checked, not bezier control points or arc bulges —
 * those routinely sit outside the shape they describe, and flagging them would
 * produce exactly the kind of noisy false positive that teaches people to
 * ignore a validator.
 */
const COORDINATE_SLACK = 4;

const MIN = -COORDINATE_SLACK;
const MAX = ICON_VIEWBOX_SIZE + COORDINATE_SLACK;

export interface GeometryIssue {
  readonly part: string;
  readonly message: string;
}

interface Token {
  readonly command: string;
  readonly params: number[];
}

/** Split path data into commands with their parameter lists. */
function tokenize(d: string): Token[] | null {
  const tokens: Token[] = [];
  const pattern = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;

  for (const match of d.matchAll(pattern)) {
    const command = match[1];
    if (command === undefined) continue;

    const spec = COMMANDS[command];
    if (spec === undefined) return null;

    const params = (match[2] ?? "")
      .split(/[\s,]+|(?=-)/)
      .map((value) => value.trim())
      .filter((value) => value !== "" && value !== "-")
      .map(Number);

    if (params.some(Number.isNaN)) return null;

    if (spec.params === 0) {
      tokens.push({ command, params: [] });
      continue;
    }

    // A command may carry several parameter sets; repeats of `M`/`m` are
    // implicit line-tos, which matters for tracking the current point.
    for (let i = 0; i < params.length; i += spec.params) {
      const slice = params.slice(i, i + spec.params);
      if (slice.length < spec.params) return null;

      const effective =
        i === 0 ? command : command === "M" ? "L" : command === "m" ? "l" : command;

      tokens.push({ command: effective, params: slice });
    }
  }

  return tokens.length === 0 ? null : tokens;
}

/** Walk a path, returning every on-path point in absolute coordinates. */
function endpoints(tokens: readonly Token[]): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];

  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;

  for (const { command, params } of tokens) {
    const spec = COMMANDS[command];
    if (spec === undefined) continue;

    const relative = spec.relative;
    const upper = command.toUpperCase();

    switch (upper) {
      case "Z":
        x = startX;
        y = startY;
        continue;

      case "H":
        x = relative ? x + (params[0] ?? 0) : (params[0] ?? 0);
        break;

      case "V":
        y = relative ? y + (params[0] ?? 0) : (params[0] ?? 0);
        break;

      default: {
        // For every remaining command the endpoint is the final coordinate
        // pair; the preceding parameters are control points or arc flags.
        const dx = params[params.length - 2] ?? 0;
        const dy = params[params.length - 1] ?? 0;

        x = relative ? x + dx : dx;
        y = relative ? y + dy : dy;
      }
    }

    if (upper === "M") {
      startX = x;
      startY = y;
    }

    points.push({ x, y });
  }

  return points;
}

/** Check one path's data. */
function checkPath(part: string, d: string): GeometryIssue[] {
  const tokens = tokenize(d);

  if (tokens === null) {
    return [{ part, message: "could not be parsed as SVG path data" }];
  }

  const outOfBounds = endpoints(tokens).filter(
    (point) => point.x < MIN || point.x > MAX || point.y < MIN || point.y > MAX,
  );

  if (outOfBounds.length === 0) return [];

  const sample = outOfBounds
    .slice(0, 3)
    .map((point) => `(${point.x}, ${point.y})`)
    .join(", ");

  return [
    {
      part,
      message: `${outOfBounds.length} point(s) outside the ${ICON_VIEWBOX_SIZE}x${ICON_VIEWBOX_SIZE} canvas: ${sample}${
        outOfBounds.length > 3 ? ", ..." : ""
      } — was this drawn on a different artboard?`,
    },
  ];
}

/** Check every path in an icon. */
export function validateGeometry(paths: PathsIr): GeometryIssue[] {
  return Object.entries(paths).flatMap(([part, shape]) => checkPath(part, shape.shape.d));
}
