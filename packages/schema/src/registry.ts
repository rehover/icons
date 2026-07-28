import { z } from "zod";
import { animationIrSchema } from "./animation.js";
import { iconMetadataSchema, slugSchema } from "./metadata.js";
import { pathsIrSchema } from "./paths.js";

/**
 * The registry: the artifact the CLI reads to install an icon.
 *
 * Split into a light index and heavy per-icon documents. `list` and `search`
 * only ever fetch the index, which keeps them fast as the set grows past a few
 * hundred icons; `add` fetches exactly the icons it needs.
 */

/**
 * A file the CLI writes into the user's project.
 *
 * `content` carries the fully rendered source rather than a template, so the
 * CLI does no code generation at install time. Everything is decided by
 * `pnpm generate` in this repo, where it is reviewed and tested.
 */
export const registryFileSchema = z.object({
  /** Path relative to the target directory, e.g. `icons/Bell.tsx`. */
  path: z.string().min(1),
  content: z.string().min(1),
  /**
   * sha256 of `content`, hex. Written into the file's provenance header so
   * `doctor` and `update` can tell an untouched file from an edited one.
   */
  hash: z.string().regex(/^[0-9a-f]{64}$/, "Expected a hex sha256 digest"),
  /** Which install root this file belongs under. */
  target: z.enum(["icons", "runtime"]),
});

export type RegistryFile = z.infer<typeof registryFileSchema>;

/** A complete icon document: everything `add` needs, and nothing more. */
export const registryIconSchema = z.object({
  metadata: iconMetadataSchema,
  paths: pathsIrSchema,
  animation: animationIrSchema,
  /** Emitted source. One flattened `.tsx` today; the shape allows more later. */
  files: z.array(registryFileSchema).min(1),
  /**
   * The runtime import specifier `files` were emitted with.
   *
   * Carried in the document rather than assumed by the CLI, which rewrites it
   * to whatever the target project uses. Two copies of this string in two
   * packages would eventually disagree, and the symptom would be an icon that
   * installs cleanly and fails to resolve its import.
   */
  runtimeImport: z.string().min(1),
  /**
   * npm packages the emitted code imports. The CLI installs any that are
   * missing. `motion` is the only entry for the current icon set.
   */
  dependencies: z.array(z.string().min(1)),
  /**
   * Minimum vendored runtime version this icon's emitted code requires.
   * `doctor` compares it against the RUNTIME_VERSION in the user's project and
   * tells them to `update` rather than letting them hit a confusing type error.
   */
  runtimeVersion: z.string().min(1),
});

export type RegistryIcon = z.infer<typeof registryIconSchema>;

/** The light per-icon record carried in the index. */
export const registryIndexEntrySchema = iconMetadataSchema.pick({
  name: true,
  slug: true,
  category: true,
  style: true,
  description: true,
  tags: true,
  aliases: true,
  searchTerms: true,
  motionLevel: true,
  featured: true,
});

export type RegistryIndexEntry = z.infer<typeof registryIndexEntrySchema>;

export const registryIndexSchema = z.object({
  /** Registry format version, independent of the animation IR version. */
  version: z.literal(1),
  /** ISO-8601 timestamp written by `pnpm generate`. */
  generatedAt: z.string().datetime(),
  /** Runtime version this registry build was produced against. */
  runtimeVersion: z.string().min(1),
  icons: z.array(registryIndexEntrySchema),
});

export type RegistryIndex = z.infer<typeof registryIndexSchema>;

/**
 * How a project consumes the runtime.
 *
 * Recorded in the user's `rehover.json` at `init` time. `vendor` copies the
 * runtime into their source tree and they own it outright; `package` keeps it
 * as an npm dependency. Both are supported everywhere, but `add`, `update`, and
 * `doctor` behave differently for each, so the choice has to be persisted
 * rather than re-guessed.
 */
export const runtimeModeSchema = z.enum(["vendor", "package"]);

export type RuntimeMode = z.infer<typeof runtimeModeSchema>;

/** The `rehover.json` config the CLI writes and reads in a user's project. */
export const projectConfigSchema = z.object({
  $schema: z.string().optional(),
  runtimeMode: runtimeModeSchema,
  /** Where icons are written, e.g. `components/rehover/icons`. */
  iconsDir: z.string().min(1),
  /** Where the vendored runtime lives. Absent in `package` mode. */
  runtimeDir: z.string().min(1).optional(),
  /** Import specifier emitted icons use to reach the runtime. */
  runtimeImport: z.string().min(1),
  /** Vendored runtime version currently installed. Absent in `package` mode. */
  runtimeVersion: z.string().min(1).optional(),
  /**
   * Alternative registry to install from.
   *
   * Absent by default, and absent means "the registry bundled into the CLI" —
   * which is where icons come from unless a team deliberately runs a mirror.
   * Writing a URL here unconditionally would send every `add` to the network
   * and quietly discard the offline, reproducible install the bundled registry
   * exists to provide.
   */
  registryUrl: z.string().url().optional(),
  /** Installed icons, by slug, for `update` and `doctor`. */
  icons: z.array(slugSchema),
});

export type ProjectConfig = z.infer<typeof projectConfigSchema>;
