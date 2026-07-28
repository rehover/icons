/**
 * `@rehover/schema` — build-time validation for everything Rehover publishes.
 *
 * This package holds Zod schemas and the metadata/registry types that only ever
 * exist at build time. It deliberately does NOT define the animation IR: those
 * types belong to `@rehover/runtime`, because the runtime is what gets copied
 * into users' projects and it must not depend on a validation library. They are
 * re-exported here so build-time consumers need only one import.
 *
 * `./contract.ts` proves at compile time that the schemas below still describe
 * exactly the runtime's shapes. It is not imported from anywhere — it contains
 * only type-level assertions, which erase completely — but it sits inside this
 * package's `tsconfig` include, so `pnpm typecheck` fails if the two ever
 * diverge.
 */

// The IR types, owned by the runtime, re-exported for convenience.
export * from "@rehover/runtime/types";

// Schemas that validate those types during `pnpm generate`.
export * from "./primitives.js";
export * from "./paths.js";
export * from "./animation.js";

// Build-time-only shapes: these have no runtime counterpart by design.
export * from "./metadata.js";
export * from "./registry.js";
export * from "./provenance.js";
