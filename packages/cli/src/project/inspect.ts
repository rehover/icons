import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { type ProjectConfig, parseProvenance } from "@rehover/schema";
import { isUnmodified } from "../registry/retarget.js";

/**
 * Working out the real state of an installed icon.
 *
 * `doctor`, `update`, and `validate` all need the same three facts about a
 * file — does it exist, did we write it, and has the user changed it since —
 * and each of them makes a different decision from those facts. Deriving them
 * in one place means the three commands can never disagree about what they are
 * looking at, which would be a particularly nasty class of bug: `doctor`
 * reporting a file as clean while `update` overwrote it as stale.
 */

export type IconStatus =
  /** Listed in config, but no file carries its provenance. */
  | "missing"
  /** Ours, untouched, and matching the registry. */
  | "clean"
  /** Ours, untouched, but built from an older registry version. */
  | "outdated"
  /** Ours originally, edited since. Never replaced without permission. */
  | "modified";

export interface InstalledIcon {
  readonly slug: string;
  /** Absolute path, or `null` when nothing on disk claims this slug. */
  readonly file: string | null;
  readonly status: IconStatus;
  /** Registry version recorded in the file's header. */
  readonly version: string | null;
}

/**
 * Find the file carrying a given slug's provenance.
 *
 * Located by header rather than by filename, because the user is free to rename
 * the component. Renaming `Bell.tsx` to `NotificationBell.tsx` is exactly the
 * kind of ownership the project promises, and it must not orphan the icon.
 */
async function findByProvenance(
  dir: string,
  slug: string,
): Promise<{ file: string; source: string } | null> {
  let entries: string[];

  try {
    entries = await readdir(dir);
  } catch {
    return null;
  }

  for (const entry of entries) {
    if (!entry.endsWith(".tsx") && !entry.endsWith(".ts")) continue;

    const file = path.join(dir, entry);
    const source = await readFile(file, "utf8");

    if (parseProvenance(source)?.id === slug) return { file, source };
  }

  return null;
}

/** Inspect one installed icon against the version the registry now ships. */
export async function inspectIcon(
  root: string,
  config: ProjectConfig,
  slug: string,
  registryVersion: string,
): Promise<InstalledIcon> {
  const found = await findByProvenance(path.join(root, config.iconsDir), slug);

  if (found === null) {
    return { slug, file: null, status: "missing", version: null };
  }

  const provenance = parseProvenance(found.source);
  const version = provenance?.version ?? null;

  if (!isUnmodified(found.source)) {
    return { slug, file: found.file, status: "modified", version };
  }

  return {
    slug,
    file: found.file,
    status: version === registryVersion ? "clean" : "outdated",
    version,
  };
}

/** Inspect every icon the config claims is installed. */
export async function inspectProject(
  root: string,
  config: ProjectConfig,
  registryVersion: string,
): Promise<InstalledIcon[]> {
  return Promise.all(
    config.icons.map((slug) => inspectIcon(root, config, slug, registryVersion)),
  );
}

/** Files of the vendored runtime that no longer match what we shipped. */
export interface RuntimeStatus {
  readonly present: boolean;
  readonly version: string | null;
  readonly modifiedFiles: string[];
}

export async function inspectRuntime(
  root: string,
  config: ProjectConfig,
): Promise<RuntimeStatus> {
  if (config.runtimeMode !== "vendor" || config.runtimeDir === undefined) {
    return { present: true, version: null, modifiedFiles: [] };
  }

  const dir = path.join(root, config.runtimeDir);
  const modifiedFiles: string[] = [];

  const walk = async (current: string): Promise<boolean> => {
    let entries;

    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch {
      return false;
    }

    for (const entry of entries) {
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }

      if (!/\.tsx?$/.test(entry.name)) continue;

      const source = await readFile(full, "utf8");
      if (!isUnmodified(source)) {
        modifiedFiles.push(path.relative(dir, full).replace(/\\/g, "/"));
      }
    }

    return true;
  };

  const present = await walk(dir);

  return {
    present,
    version: config.runtimeVersion ?? null,
    modifiedFiles: modifiedFiles.sort(),
  };
}
