/**
 * `@rehover/schema` — the shape of everything.
 *
 * This package holds types and Zod schemas only. It intentionally has no
 * dependency on React, Motion, or Node APIs, so the CLI can validate an icon,
 * the website can render one's details, and the compiler can emit one, all from
 * the same definitions.
 */

export * from "./primitives.js";
export * from "./paths.js";
export * from "./animation.js";
export * from "./metadata.js";
export * from "./registry.js";
export * from "./provenance.js";
