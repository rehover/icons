# @rehover/runtime

The animation engine behind [Rehover](https://rehover.dev) icons: an authoring
DSL, a spec-to-IR compiler, and a Motion renderer.

Most people never install this. `npx @rehover/icons init` copies it into your
project by default, so you own it outright and your icons have no Rehover
dependency at all. This package exists for teams who would rather take the
dependency and receive updates from npm:

```bash
npx @rehover/icons init --runtime=package
```

## What it does

An icon is described as **parts** and **states**, never as Motion variants:

```ts
const paths = definePaths({
  body: path("M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 14 6 9"),
  clapper: path("M10.5 18.5a2 2 0 0 0 3 0"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 11, origin: at(12, 3), cycles: 2 }),
      clapper: follow("body", { lag: 80, gain: 1.35 }),
    },
  },
});

export const Bell = createIcon({ paths: paths.ir, animation, displayName: "Bell" });
```

`defineAnimation` is generic over the part ids `definePaths` declared, so
animating a part that does not exist is a compile error rather than an icon that
silently never moves.

## Three ideas worth knowing

**Everything is parallel.** There is no implicit ordering. Two gestures with the
same delay start together; anything that happens later says so with an explicit
`delay`. `sequence()` and `stagger()` compute those delays at authoring time, so
the compiled output never has to express ordering.

**States, not sequences.** A hover swing, a looping heartbeat, and a folder flap
that opens *and stays open* are three different shapes in time. `hold: true`
travels to a position and remains there for as long as the icon is in that
state — something a flat list of steps cannot express.

**Triggers are separate from animations.** The same compiled motion runs under
`hover`, `tap`, `focus`, `inView`, `always`, or `controlled`. That is how a docs
site can play an icon when you hover its *card* rather than the glyph, with no
fork and no per-icon special casing.

## Entry points

| Import | Contents | Environment |
| --- | --- | --- |
| `@rehover/runtime` | Everything, including the renderer. | Client |
| `@rehover/runtime/compiler` | Authoring and compilation only. | Any, incl. Node |
| `@rehover/runtime/types` | The IR types and constants. No dependencies. | Any |

The compiler entry has no React or Motion in its module graph, so build scripts
and validators can compile and inspect icons without a DOM.

## Rendering

`createIcon` binds one icon's data at module scope, which is what emitted icons
use. When you only know which icon you need at runtime — a picker, a docs page, a
CMS field — use `DynamicIcon` and pass the data as props. Building a component
inside a render changes its identity and makes React remount the subtree.

```tsx
<DynamicIcon paths={paths} animation={animation} size={32} />
```

## What it costs you

Peer dependencies on `react` and `motion`, and nothing else. No Zod, no
validation library, no schema parsing at runtime — icons are validated when the
registry is built, not in your users' browsers.

Animations are restricted to transforms and opacity, which never trigger layout
or paint.

MIT licensed. [Documentation](https://rehover.dev/docs/animation).
