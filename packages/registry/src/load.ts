import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { IconDefinition } from "./define-icon.js";
import { ICONS_DIR, REQUIRED_ICON_FILES } from "./locations.js";

/**
 * Discovering and loading authored icons.
 *
 * Icons are found by walking the filesystem rather than by reading a manifest.
 * A manifest would be one more thing to forget to update, and "I added the
 * files but the icon does not appear" is exactly the kind of papercut that
 * makes contributing feel unreliable.
 */

export interface LoadedIcon {
  /** Absolute path to the icon's source directory. */
  readonly dir: string;
  /** Directory name, which must match the component name. */
  readonly dirName: string;
  readonly definition: IconDefinition;
  /** Raw source, kept for flattening. */
  readonly pathsSource: string;
  readonly specSource: string;
}

/** List the icon directories, sorted for deterministic output. */
export async function listIconDirs(): Promise<string[]> {
  const entries = await readdir(ICONS_DIR, { withFileTypes: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );

  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

/** Load one icon, failing with the directory name attached. */
export async function loadIcon(dirName: string): Promise<LoadedIcon> {
  const dir = path.join(ICONS_DIR, dirName);

  for (const file of REQUIRED_ICON_FILES) {
    try {
      await readFile(path.join(dir, file), "utf8");
    } catch {
      throw new Error(`${dirName}: missing required file "${file}"`);
    }
  }

  const [pathsSource, specSource] = await Promise.all([
    readFile(path.join(dir, "paths.ts"), "utf8"),
    readFile(path.join(dir, "animation.spec.ts"), "utf8"),
  ]);

  // Importing runs `defineIcon`, which is where metadata parsing and the
  // spec compilation happen. An invalid icon therefore fails here, loudly,
  // rather than producing a broken registry entry.
  const module: unknown = await import(pathToFileURL(path.join(dir, "index.ts")).href);

  const definition = (module as { default?: IconDefinition }).default;

  if (definition === undefined) {
    throw new Error(`${dirName}: index.ts must default-export defineIcon({ ... })`);
  }

  return { dir, dirName, definition, pathsSource, specSource };
}

/** Load every icon in the registry. */
export async function loadIcons(): Promise<LoadedIcon[]> {
  const dirs = await listIconDirs();

  return Promise.all(dirs.map(loadIcon));
}
