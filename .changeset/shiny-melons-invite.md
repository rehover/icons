---
"@rehover/icons": minor
"@rehover/runtime": minor
"@rehover/schema": minor
---

First public release.

**`@rehover/runtime`** — the animation engine. Icons are described as parts and
states using a small gesture vocabulary (`swing`, `pulse`, `follow`, `shift`,
`draw`, `fade`, plus a raw `keyframes` escape hatch) and compiled to a plain
JSON intermediate representation. Depends on nothing but React and Motion, so it
can be copied into a project without dragging a dependency tree along.

**`@rehover/schema`** — Zod schemas validating the IR, icon metadata, and the
registry format, with compile-time assertions that the schemas and the runtime's
types cannot drift apart.

**`@rehover/icons`** — the CLI, with the icon registry bundled in so installs
work offline and reproducibly. Ships `init`, `add`, `list`, `search`, `update`,
`doctor`, and `validate`. Every emitted file carries a provenance header, which
is what lets `update` replace files nobody has touched while refusing to
overwrite ones you have edited.

Three icons to start: Bell, Heart, and Folder.
