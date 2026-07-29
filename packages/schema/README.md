# @rehover/schema

Build-time validation for everything [Rehover](https://rehover.dev) publishes.

This package holds Zod schemas plus the metadata and registry types that only
ever exist at build time. It is published so that anyone building tooling around
the registry — a private mirror, a design-system audit, a Figma exporter — can
validate the same artifacts the CLI does.

```ts
import { registryIndexSchema, registryIconSchema } from "@rehover/schema";

const index = registryIndexSchema.parse(await fetchJson("/r/registry.json"));
const bell = registryIconSchema.parse(await fetchJson("/r/icons/bell.json"));
```

## It does not define the animation IR

Those types belong to [`@rehover/runtime`](https://www.npmjs.com/package/@rehover/runtime)
and are re-exported here for convenience.

The direction matters. The runtime is what gets copied into users' projects, so
it cannot import a package that depends on Zod without dragging a schema
validator into their browser bundle to re-check data that was already proved
correct at build time. The runtime defines the shapes; this package validates
them.

`src/contract.ts` asserts at compile time that the schemas still describe exactly
the runtime's types, so the two cannot drift apart silently. It has already
caught one mismatch that no runtime test would have.

## What is in here

- **IR schemas** — animation, paths, transitions, easings, origins.
- **Metadata schemas** — categories, motion levels, slugs, search terms.
- **Registry schemas** — the index, per-icon documents, and `rehover.json`.
- **Provenance helpers** — reading and writing the header that lets the CLI tell
  an untouched file from an edited one.

MIT licensed.
