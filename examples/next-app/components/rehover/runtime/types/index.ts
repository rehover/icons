// @rehover runtime/types/index.ts v0.1.0 37e9d13061af096c680ab934fc29330fd67f4418de7fca2bfda5bbd29af84b85
/**
 * `@rehover/runtime/types` — the IR shapes, with no dependencies at all.
 *
 * Importable from anywhere: the browser, a Node script, or a user's project
 * after vendoring. `@rehover/schema` builds its Zod schemas against these, so
 * the validated shape and the rendered shape are the same shape by
 * construction.
 */

export * from "./primitives";
export * from "./paths";
export * from "./animation";
