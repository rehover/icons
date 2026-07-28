import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Where things live on disk.
 *
 * Centralised so the generator, the validator, and the scaffolder cannot drift
 * apart about it, and so relocating a directory is a one-line change.
 */

const here = path.dirname(fileURLToPath(import.meta.url));

/** Root of `packages/registry`. */
export const PACKAGE_ROOT = path.resolve(here, "..");

/** Authored icon sources, one directory per icon. */
export const ICONS_DIR = path.join(PACKAGE_ROOT, "src", "icons");

/**
 * The runtime's source tree, copied verbatim when a project vendors it.
 *
 * Reached by path rather than by import because these files are shipped as
 * text, not executed here.
 */
export const RUNTIME_SRC_DIR = path.resolve(PACKAGE_ROOT, "..", "runtime", "src");

/**
 * Generated artifacts.
 *
 * Committed to the repository, never hand-edited. CI re-runs `pnpm generate`
 * and fails on any diff, which is what keeps "generated" from quietly becoming
 * "generated once, then patched by hand".
 */
export const GENERATED_DIR = path.join(PACKAGE_ROOT, "generated");

/** Full per-icon registry documents, fetched by `add`. */
export const GENERATED_ICONS_DIR = path.join(GENERATED_DIR, "icons");

/** Emitted single-file components, typechecked as part of this package. */
export const GENERATED_SOURCES_DIR = path.join(GENERATED_DIR, "sources");

/** The light index, fetched by `list` and `search`. */
export const REGISTRY_INDEX_FILE = path.join(GENERATED_DIR, "registry.json");

/** The vendorable runtime file set, written by `init --runtime=vendor`. */
export const GENERATED_RUNTIME_FILE = path.join(GENERATED_DIR, "runtime.json");

/**
 * The specifier emitted icons import the runtime from.
 *
 * Matches the default `iconsDir`/`runtimeDir` layout the CLI's `init` creates.
 * Projects that choose different directories get this rewritten at install
 * time; this is the value baked into the published registry.
 */
export const DEFAULT_RUNTIME_IMPORT = "@/components/rehover/runtime";

/** Files every authored icon directory must contain. */
export const REQUIRED_ICON_FILES = [
  "index.ts",
  "paths.ts",
  "animation.spec.ts",
  "metadata.ts",
] as const;
