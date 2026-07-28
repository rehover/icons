/**
 * `@rehover/runtime/types` — the IR shapes, with no dependencies at all.
 *
 * Importable from anywhere: the browser, a Node script, or a user's project
 * after vendoring. `@rehover/schema` builds its Zod schemas against these, so
 * the validated shape and the rendered shape are the same shape by
 * construction.
 */

export * from "./primitives.js";
export * from "./paths.js";
export * from "./animation.js";
