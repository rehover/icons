# Icon Animation Prompt

Change only the icon details below, then paste this entire file to the AI.

Before generating code, deeply analyze the icon as if it were a real physical object. Do not create a generic animation pattern. The animation must communicate the purpose, weight, material, and physical behaviour of the icon itself.

Think through:

- What real-world object does this icon represent?
- What action would naturally happen to this object?
- What parts have weight, inertia, tension, elasticity, or momentum?
- Which parts should move together and which parts should react afterward?
- What physics would happen if this object existed in the real world?
- What micro-interactions would make the icon feel alive and intentional?

The animation should feel designed specifically for this icon, not reused from another icon.

Avoid:

- Random floating
- Generic bouncing
- Unrelated shaking
- Arbitrary rotations
- Animations that could belong to any icon

Prefer:

- Cause and effect motion
- Physical reactions
- Momentum
- Spring behaviour
- Follow-through
- Anticipation
- Overshoot and settling
- Mechanical relationships between parts

Example:
A download icon should not simply move up and down. The arrow should behave like an object being pulled by gravity, released, accelerating, landing, and settling.
A notification bell should not just rotate. The bell body should swing from its mount, and the clapper should react with delayed momentum.
A lock icon should not just scale. The shackle should mechanically open around its hinge.

---

ICON NAME: Upload

WHAT IT IS: An arrow rising out of a tray.

PHYSICAL INTERPRETATION:
The icon represents sending or lifting something upward.

The animation should communicate:

- upward movement
- release of an object
- transfer of information/data
- lightness after leaving the tray
- a physical relationship between the arrow and container

Think deeply about:

- Does the arrow push against the tray before leaving?
- Does it accelerate upward?
- Does the tray react slightly after the arrow leaves?
- Does the arrow have momentum?
- Does the motion need anticipation before the main action?
- Does it need a subtle settle when returning?

HOW IT MOVES:
Design a custom physics-based upload interaction.

The animation should:

1. Begin with a natural resting state.
2. Create anticipation before movement.
3. Lift the arrow with believable acceleration.
4. Include momentum or spring behaviour.
5. React with subtle secondary motion where appropriate.
6. Return smoothly with realistic settling.

Do not animate this like a generic UI loading effect.

---

REFERENCE SVG (optional — delete if not using one):

<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3"><path d="M440-320v-326L336-542l-56-58 200-200 200 200-56 58-104-104v326h-80ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z"/></svg>

````

**Return exactly two files — `paths.ts` and `animation.spec.ts` — and nothing else.**

No component.
No metadata.
No JSX.
No CSS.
No explanation.

Import only from:
- `@rehover/runtime/compiler`
- `./paths.js`

Use only the API below.
Do not invent options.

---

## Animation Design Rules

Before writing paths or animation:

1. Identify meaningful physical parts.
2. Split the icon into parts that have independent movement.
3. Every part must exist because it contributes to the animation.
4. Every movement must have a reason connected to the icon meaning.

A part should not exist only to satisfy validation.

---

## Using the reference SVG

Treat SVG as a visual reference only.

Never paste or mathematically transform the original path data.

- Filled silhouette icons must be redrawn as strokes.
- Convert filled shapes into meaningful centerline geometry.
- Preserve recognisability at 16px.
- Simplify toward Lucide-style geometry.

Material SVG rules:
- Original viewBox `0 -960 960 960`
- Output viewBox is always `0 0 24 24`
- Convert coordinates manually.

---

## paths.ts

```ts
import { definePaths, path } from "@rehover/runtime/compiler";

export const paths = definePaths({
  body: path("M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 14 6 9"),
  clapper: path("M10.5 18.5a2 2 0 0 0 3 0"),
});
````

Rules:

- 24×24 viewBox.
- 2-unit stroke.
- Round caps.
- Keep points inside −4…28.
- Part ids must be camelCase.
- Declaration order equals paint order.
- Every path starts with `M` or `m`.
- Use `filled:true` only when necessary.

Every part must animate.

If something is visually static:

- Merge it into another moving path.
- Do not create inert paths.

---

# animation.spec.ts

```ts
import { at, defineAnimation, follow, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      body: swing({
        angle: 11,
        origin: at(12, 3),
        cycles: 2,
        duration: 700,
      }),
      clapper: follow("body", {
        lag: 80,
        gain: 1.35,
      }),
    },
  },
});
```

---

## Physics Requirements

When choosing gestures:

Prefer:

- `settle`
- `bounce`
- `swingy`
- `follow`
- delayed reactions
- spring-like motion

Use physics intentionally:

- Heavy objects → slower acceleration, stronger settle.
- Light objects → faster movement, softer landing.
- Hinged objects → rotation around a realistic pivot.
- Attached objects → follow with lag.
- Flexible objects → overshoot and return.

Never add physics just for decoration.

The motion should explain the icon.

---

## Gestures

All accept:
`delay`
`duration`
`ease`
`repeat`
`repeatType`

Available:

| Gesture   | Options                            |
| --------- | ---------------------------------- |
| swing     | angle, origin, cycles, decay, hold |
| pulse     | scale, lift, origin                |
| shift     | x, y                               |
| draw      | from, to                           |
| fade      | to, from                           |
| follow    | partId, lag, gain                  |
| keyframes | raw props                          |

Only use supported options.

---

## Final Validation Before Answering

Think deeply before output.

Verify:

✓ Animation belongs specifically to this icon  
✓ Motion has physical reasoning  
✓ No generic animation pattern  
✓ Parts have meaningful roles  
✓ Movement has cause and effect  
✓ Physics feels natural  
✓ Every part animates  
✓ Only two files are returned  
✓ No explanation is included
