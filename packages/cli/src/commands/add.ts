import path from "node:path";
import type { RegistryIndex } from "@rehover/schema";
import { type WriteOutcome, writeManagedFile } from "../fs/write.js";
import { findProjectRoot, requireConfig, writeConfig } from "../project/config.js";
import { ensureDependencies } from "../project/dependencies.js";
import { detectPackageManager } from "../project/detect.js";
import { retargetIcon } from "../registry/retarget.js";
import { resolveSource } from "../registry/source.js";
import { CliError, log } from "../ui/log.js";

/**
 * `rehover add bell heart folder`
 *
 * Copies icons into the project. The interesting part is what it refuses to do:
 * an icon the user has edited is never silently replaced.
 */

export interface AddOptions {
  cwd: string;
  registry?: string;
  install?: boolean;
  overwrite?: boolean;
}

/**
 * Find an icon by slug, alias, or component name.
 *
 * Aliases are matched because people reach for the name they have in their
 * head — `trash` for `Delete` — and failing on a reasonable synonym makes a
 * library feel smaller than it is.
 */
function findEntry(index: RegistryIndex, query: string): RegistryIndex["icons"][number] | null {
  const needle = query.toLowerCase();

  return (
    index.icons.find(
      (icon) =>
        icon.slug === needle ||
        icon.name.toLowerCase() === needle ||
        icon.aliases.includes(needle),
    ) ?? null
  );
}

/** Suggest alternatives for a slug that did not match. */
function suggest(index: RegistryIndex, query: string): string[] {
  const needle = query.toLowerCase();

  return index.icons
    .filter((icon) => icon.searchTerms.some((term) => term.includes(needle)))
    .slice(0, 5)
    .map((icon) => icon.slug);
}

/** How each outcome is reported. */
const OUTCOME_MESSAGE: Record<WriteOutcome, (file: string) => string> = {
  created: (file) => file,
  updated: (file) => `${file} (updated)`,
  unchanged: (file) => `${file} (already current)`,
  modified: (file) => `${file} — you have edited this; kept your version`,
  foreign: (file) => `${file} — already exists and was not written by Rehover; kept it`,
};

export async function add(slugs: string[], options: AddOptions): Promise<void> {
  if (slugs.length === 0) {
    throw new CliError("Nothing to add.", "Try: npx @rehover/icons add bell");
  }

  const root = await findProjectRoot(options.cwd);
  const config = await requireConfig(root);
  const source = resolveSource(options.registry ?? config.registryUrl);

  const index = await source.index();

  // Everything is resolved before anything is written, so a typo in the third
  // slug does not leave the project half-updated.
  const entries = slugs.map((slug) => {
    const entry = findEntry(index, slug);

    if (entry === null) {
      const alternatives = suggest(index, slug);
      throw new CliError(
        `No icon called "${slug}".`,
        alternatives.length > 0
          ? `Did you mean: ${alternatives.join(", ")}?`
          : "Run `npx @rehover/icons list` to see what is available.",
      );
    }

    return entry;
  });

  log.blank();

  const installed: string[] = [];
  const dependencies = new Set<string>();
  let blocked = 0;

  for (const entry of entries) {
    const icon = await source.icon(entry.slug);

    for (const dependency of icon.dependencies) dependencies.add(dependency);

    for (const file of icon.files) {
      if (file.target !== "icons") continue;

      const { content } = retargetIcon(file.content, {
        from: icon.runtimeImport,
        to: config.runtimeImport,
        id: icon.metadata.slug,
        version: icon.runtimeVersion,
      });

      const target = path.join(root, config.iconsDir, file.path);
      const relative = path.relative(root, target).replace(/\\/g, "/");

      const { outcome } = await writeManagedFile(target, content, {
        force: options.overwrite ?? false,
      });

      const message = OUTCOME_MESSAGE[outcome](relative);

      switch (outcome) {
        case "created":
        case "updated":
          log.success(message);
          break;
        case "unchanged":
          log.skip(message);
          break;
        case "modified":
        case "foreign":
          log.warn(message);
          blocked += 1;
          break;
      }
    }

    installed.push(entry.slug);
  }

  await writeConfig(root, { ...config, icons: [...config.icons, ...installed] });

  if (blocked > 0) {
    log.blank();
    log.detail("Pass --overwrite to replace files you have changed.");
  }

  log.blank();
  await ensureDependencies(root, [...dependencies], await detectPackageManager(root), {
    install: options.install ?? true,
  });

  log.blank();
}
