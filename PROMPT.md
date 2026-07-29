# Icon prompt

Change the lines below, paste this whole file to an AI.

```
ICON NAME:    Upload
WHAT IT IS:   An arrow rising out of a tray.
HOW IT MOVES: The arrow lifts and fades, then returns from below.

REFERENCE SVG (optional — delete if not using one):
<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3"><path d="M440-320v-326L336-542l-56-58 200-200 200 200-56 58-104-104v326h-80ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z"/></svg>
```

**Return exactly two files — `paths.ts` and `animation.spec.ts` — and nothing
else.** No component, no metadata, no JSX, no CSS, no explanation. Import only
from `@rehover/runtime/compiler` and `./paths.js`. Use only the API below; do
not invent options.

---

## Using the reference SVG

Take it as a picture of what to draw, not as data to convert. **Never paste or
arithmetically rescale the source path data.**

- **Filled silhouette** (Material Symbols, `viewBox="0 -960 960 960"`, a single
  `<path>` with `fill`) → **redraw it from scratch as strokes.** A fill path
  traces the outline of the ink; a stroked path traces the centreline. Rescaling
  one into the other gives you a hollow double-outline of every shape.
- **Already stroked at 24×24** (Lucide, Feather, Tabler) → the geometry can carry
  over close to as-is, but still split it into the parts the motion needs.
- Mind the axis: Material's `0 -960 960 960` puts y in −960…0, so its y values
  are negative and grow downward. Your output is plain `0 0 24 24`.
- Keep the silhouette recognisable and drop the detail that will not survive
  16px. Simplify toward Lucide's weight.

---

## paths.ts

```ts
import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  body: path("M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 14 6 9"),
  clapper: path("M10.5 18.5a2 2 0 0 0 3 0"),
});
```

- 24×24 viewBox, 2-unit stroke, round caps. Keep points inside −4…28.
- Part ids: **camelCase, lowercase first letter**. Declaration order = paint order.
- Every `d` starts with `M` or `m`.
- `path(d, { filled: true })` to fill instead of stroke. Rarely needed.
- **Every part must move in at least one state** — an inert part fails
  validation. Merge static geometry into another path (`"M… Z M…"`) instead of
  giving it its own id.

## animation.spec.ts

```ts
import { at, defineAnimation, follow, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 11, origin: at(12, 3), cycles: 2, duration: 700 }),
      clapper: follow("body", { lag: 80, gain: 1.35 }),
    },
  },
});
```

- Named export `paths`, **default** export for the animation.
- The `.js` in `./paths.js` is required.
- `rest: {}` is mandatory and stays empty — the compiler fills it in.
- Everything in a state runs in parallel; order it with `delay`.
- `trigger`: `hover` `tap` `focus` `inView` `always` `controlled`
- `reducedMotion`: `static` `opacity` `none`

---

## Gestures

All accept: `delay` `duration` `ease` `repeat` (`number | "whileActive"`)
`repeatType` (`loop | reverse | mirror`).

| Gesture                         | Options                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `swing({ angle })`              | `angle` (deg, + is clockwise), `origin`, `cycles` = 2, `decay` = 0.6, `hold` = false |
| `pulse({ scale })`              | `scale` ⟳, `lift` (− is up), `origin`                                                |
| `shift({ x, y })`               | `x` ⟳ / `y` ⟳ in canvas units, − y is up                                             |
| `draw({ from, to })`            | defaults 0 → 1, animates `pathLength`                                                |
| `fade({ to, from })`            | `to` required                                                                        |
| `follow(partId, { lag, gain })` | replays another part's motion `lag` ms later, amplitude × `gain`                     |
| `keyframes(values, { origin })` | raw props, each value ⟳ — escape hatch                                               |

**⟳ marks the only options that accept waypoint arrays** (`[1, 1.16, 1]`).
Every other option above is a single `number` and an array is a type error.
There is no multi-step `fade`, `draw`, or `swing` — for those, use
`keyframes({ opacity: [1, 1, 0, 1] })`.

- `hold: true` → rotate and **stay** for the state (a lid opening). Otherwise it
  returns.
- `follow` targets a part that **moves in that state**; no cycles.
- Animatable props, and only these:
  `x` `y` `scale` `scaleX` `scaleY` `rotate` `opacity` `pathLength`

## Origins

Named (relative to the part's own bbox):
`center` `top` `bottom` `left` `right` `topLeft` `topRight` `bottomLeft` `bottomRight`

`at(x, y)` for an absolute point on the 24×24 canvas — use it when several parts
must pivot as one rigid body (Bell's clapper hangs inside the bell and swings
around the bell's mount, not its own centre).

## Easings

`smooth` (default) `snap` `anticipate` `heartbeat` `settle` `bounce` `swingy` `linear`

`settle` `bounce` `swingy` are springs — **a `duration` next to them is
ignored**, so don't write both.

---

## Before answering

- Part ids identical in both files; every animated part exists in `paths.ts`.
- No inert parts, no invented options, no properties outside the eight above.
- Two files only.
