# Icon Animation Prompt

Change only the icon details below and paste this whole file to the AI.

Before generating code, deeply analyze the icon. Do not use generic animations. The motion must belong specifically to this icon and communicate what the icon represents.

Think about:

- What real object/action does this represent?
- How would it move in the physical world?
- Which parts have weight, momentum, tension, or delayed reaction?
- What cause-and-effect motion would make it feel alive?

Avoid:

- Random floating
- Generic bouncing
- Unrelated shaking
- Reused animation patterns

Prefer:

- Natural physics
- Anticipation
- Momentum
- Follow-through
- Spring/settle behaviour
- Secondary reactions between parts

The animation should feel like the icon is performing its actual action.

Example:

- Upload → arrow should feel like it is being lifted/released, with acceleration and settling.
- Bell → body swings from its mount and clapper reacts with delay.
- Lock → shackle rotates around a hinge.

---

ICON NAME: Upload

WHAT IT IS:
An arrow rising out of a tray.

HOW IT MOVES:
Create a physics-based upload interaction.

The arrow should:

- Start naturally at rest
- Have anticipation before moving
- Lift with believable momentum
- Return with smooth settling

The tray/other parts should react only if physically meaningful.

Do not make this a generic hover animation.

---

REFERENCE SVG (optional):

<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3"><path d="M440-320v-326L336-542l-56-58 200-200 200 200-56 58-104-104v326h-80ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z"/></svg>

---

Return exactly two files:

- `paths.ts`
- `animation.spec.ts`

Nothing else.

No component, JSX, CSS, metadata, or explanation.

Use only:

- `@rehover/runtime/compiler`
- `./paths.js`

Do not invent API options.

---

## Rules

- Treat SVG as a visual reference, not data.
- Redraw paths manually.
- Keep 24×24 viewBox.
- Use meaningful animated parts only.
- Every part must animate.
- Part names: camelCase.
- Paths must start with M/m.
- Do not use unsupported properties.

Use physics intentionally:

- Heavy objects → slower, stronger settling.
- Light objects → quicker, softer motion.
- Connected parts → use follow/lag.
- Hinged parts → rotate around realistic origins.

Before answering verify:
✓ Animation matches the icon meaning  
✓ Motion feels physically believable  
✓ No generic animation  
✓ Every part moves  
✓ Only two files are returned
