<div align="center">

# Rehover

**Animated icons for React. You copy the source, so you own the result.**

[Documentation](https://rehover.dev/docs) · [Browse icons](https://rehover.dev/icons) · [Animation DSL](https://rehover.dev/docs/animation)

</div>

```bash
npx @rehover/icons init
npx @rehover/icons add bell heart folder
```

An icon lands in your components directory as an ordinary React component. If
its motion is not right for your interface, you open the file and change it —
there is no theming API to learn and no upstream maintainer to convince.

```tsx
import { Bell } from "@/components/rehover/icons/Bell";

<Bell label="Notifications" />;
```

---

## Repository layout

```
apps/
  website/          rehover.dev — landing, icon browser, docs
examples/
  next-app/         a real project consuming CLI output
packages/
  cli/              @rehover/icons — the CLI, with the registry bundled in
  runtime/          @rehover/runtime — DSL, compiler, Motion renderer
  schema/           @rehover/schema — Zod schemas for build-time validation
  registry/         icon sources and the generation pipeline (private)
tooling/            shared eslint, tsconfig, and vitest configuration
```

## How an icon is built

Every icon is four small files, and none of them contain animation code:

```
packages/registry/src/icons/Bell/
  paths.ts            geometry, and nothing else
  animation.spec.ts   how it moves, described as intent
  metadata.ts         name, category, tags, aliases
  index.ts            one call to defineIcon()
```

`pnpm generate` compiles those into the published registry: a per-icon JSON
document, a flattened single-file component, and a searchable index. Nothing in
`generated/` is ever edited by hand, and CI fails if regenerating produces a
diff.

### Motion is described, not hand-coded

```ts
export default defineAnimation(paths, {
  trigger: "hover",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 11, origin: at(12, 3), cycles: 2 }),
      clapper: follow("body", { lag: 80, gain: 1.35 }),
    },
  },
});
```

That compiles to an intermediate representation which is **plain JSON** — no
functions, no closures. Which is why the website can show you an icon's
animation without executing it, the validator can lint motion, and a CSS or
Lottie backend would be a sibling of the Motion renderer rather than a rewrite.

## Working on it

```bash
pnpm install
pnpm generate          # rebuild the registry from icon sources
pnpm dev               # website at localhost:3000
pnpm test              # 180+ tests across four packages
pnpm typecheck
pnpm lint
```

### Adding an icon

```bash
pnpm create-icon Bookmark
```

Scaffolds the four files, already valid. Fill in the geometry, describe the
motion, then `pnpm generate`. There is no registry list to add yourself to and
no barrel to update — everything is derived from what is on disk.

```bash
pnpm validate-icons
```

Checks the things only visible across the whole set: duplicate slugs, aliases
colliding with other icons' names, paths drawn on the wrong artboard, parts that
are drawn but never animated.

## Design notes

A few decisions that explain the shape of the codebase:

**The runtime has no dependencies beyond React and Motion.** It gets copied into
users' projects, so anything it imports becomes theirs. Validation happens when
the registry is built, never in a user's browser.

**Every emitted file carries a provenance header** recording the hash of its
contents as delivered. That single line is what makes vendoring safe: `update`
can prove whether you have edited a file, and refuses to overwrite one you have.

**Triggers are separate from animations.** The same compiled motion runs under
hover, tap, focus, scroll, or your own state. That decoupling is why the website
can play an icon when you hover its card rather than the 24px glyph.

**Origins carry a coordinate space.** Named origins are relative to a part's own
bounding box; `at(x, y)` is absolute on the canvas. A bell's clapper hangs inside
the bell and must swing around the bell's mount — no bbox-relative origin can
say that.

## Contributing

Issues and pull requests welcome. Run `pnpm test`, `pnpm lint`, and
`pnpm typecheck` before opening one, and include a changeset (`pnpm changeset`)
for anything that changes published behaviour.

MIT licensed.
