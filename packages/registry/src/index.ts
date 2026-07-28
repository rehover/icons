/**
 * `@rehover/registry` — icon sources and the pipeline that publishes them.
 *
 * Private to the workspace. Consumers reach icons through the generated
 * registry documents or the CLI, never through this package.
 */

export { defineIcon, type IconDefinition } from "./define-icon.js";
export { emitIconSource, type EmitIconOptions, type EmittedIcon } from "./emit.js";
export { generate, type GenerateResult } from "./generate.js";
export { validateGeometry, type GeometryIssue } from "./geometry.js";
export { listIconDirs, loadIcon, loadIcons, type LoadedIcon } from "./load.js";
export { validateIcons, type ValidationIssue } from "./validate.js";
export * from "./locations.js";
