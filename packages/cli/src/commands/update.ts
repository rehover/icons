import path from "node:path";
import { writeManagedFile } from "../fs/write.js";
import { findProjectRoot, requireConfig, writeConfig } from "../project/config.js";
import { inspectProject } from "../project/inspect.js";
import { retargetIcon } from "../registry/retarget.js";
import { resolveSource } from "../registry/source.js";
import { CliError, log } from "../ui/log.js";

/**
 * `rehover update`
 *
 * Brings installed icons — and optionally the vendored runtime — up to what the
 * registry currently ships.
 *
 * The rule this command exists to honour: **it replaces files it wrote that
 * nobody has touched, and nothing else.** An icon you have edited is skipped
 * and reported, never merged and never silently reconciled. Vendoring source
 * into someone's repository is only a defensible design if the tool that put it
 * there can be trusted not to take it back.
 *
 * `--force` exists because sometimes you do want to discard your changes, but
 * it has to be typed out.
 */

export interface UpdateOptions {
  cwd: string;
  registry?: string;
  /** Also refresh the vendored runtime. */
  runtime?: boolean;
  /** Replace icons the user has edited. */
  force?: boolean;
  /** Report what would change without writing. */
  dryRun?: boolean;
}

export async function update(slugs: string[], options: UpdateOptions): Promise<void> {
  const root = await findProjectRoot(options.cwd);
  const config = await requireConfig(root);
  const source = resolveSource(options.registry ?? config.registryUrl);

  const index = await source.index();
  const installed = await inspectProject(root, config, index.runtimeVersion);

  const requested =
    slugs.length === 0
      ? installed
      : slugs.map((slug) => {
          const match = installed.find((icon) => icon.slug === slug);

          if (match === undefined) {
            throw new CliError(
              `"${slug}" is not installed in this project.`,
              `Add it with: npx @rehover/icons add ${slug}`,
            );
          }

          return match;
        });

  const dryRun = options.dryRun ?? false;

  log.blank();

  let changed = 0;
  let skipped = 0;

  for (const icon of requested) {
    if (icon.status === "clean") {
      log.skip(`${icon.slug} already current`);
      continue;
    }

    if (icon.status === "missing") {
      log.warn(`${icon.slug} has no file — run \`add ${icon.slug}\` to reinstall`);
      skipped += 1;
      continue;
    }

    if (icon.status === "modified" && options.force !== true) {
      log.warn(`${icon.slug} has your edits — kept`);
      skipped += 1;
      continue;
    }

    const document = await source.icon(icon.slug);
    const file = document.files.find((entry) => entry.target === "icons");

    if (file === undefined) {
      log.warn(`${icon.slug} has no installable file in the registry`);
      continue;
    }

    const { content } = retargetIcon(file.content, {
      from: document.runtimeImport,
      to: config.runtimeImport,
      id: document.metadata.slug,
      version: document.runtimeVersion,
    });

    // Written back to wherever the file actually lives, which may not be the
    // name the registry uses — renaming an installed icon is allowed, and
    // `update` must not resurrect the original filename alongside it.
    const target = icon.file ?? path.join(root, config.iconsDir, file.path);
    const relative = path.relative(root, target).replace(/\\/g, "/");

    if (dryRun) {
      log.info(`would update ${relative}`);
      changed += 1;
      continue;
    }

    const { outcome } = await writeManagedFile(target, content, {
      force: options.force ?? false,
    });

    if (outcome === "updated" || outcome === "created" || outcome === "modified") {
      log.success(`${relative}`);
      changed += 1;
    } else if (outcome === "unchanged") {
      log.skip(`${relative} already current`);
    } else {
      log.warn(`${relative} was not written by Rehover — kept`);
      skipped += 1;
    }
  }

  if (options.runtime === true) {
    await updateRuntime(root, config, source, { dryRun, force: options.force ?? false });
  }

  log.blank();

  if (dryRun) {
    log.info(`${changed} file(s) would change. Re-run without --dry-run to apply.`);
  } else {
    log.info(`${changed} updated, ${skipped} left alone.`);
  }

  if (skipped > 0 && options.force !== true) {
    log.detail("Pass --force to replace files you have changed.");
  }

  log.blank();
}

/** Refresh the vendored runtime, file by file, with the same edit protection. */
async function updateRuntime(
  root: string,
  config: Awaited<ReturnType<typeof requireConfig>>,
  source: ReturnType<typeof resolveSource>,
  { dryRun, force }: { dryRun: boolean; force: boolean },
): Promise<void> {
  if (config.runtimeMode !== "vendor" || config.runtimeDir === undefined) {
    log.skip("Runtime comes from npm — update it with your package manager.");
    return;
  }

  const manifest = await source.runtime();
  let written = 0;
  let kept = 0;

  for (const file of manifest.files) {
    const target = path.join(root, config.runtimeDir, file.path);

    if (dryRun) {
      written += 1;
      continue;
    }

    const { outcome } = await writeManagedFile(target, file.content, { force });

    if (outcome === "modified" || outcome === "foreign") {
      log.warn(`kept your ${config.runtimeDir}/${file.path}`);
      kept += 1;
    } else if (outcome !== "unchanged") {
      written += 1;
    }
  }

  if (dryRun) {
    log.info(`would refresh the runtime to ${manifest.version}`);
    return;
  }

  // Only recorded once the files are actually on disk, so a partially applied
  // update cannot leave the config claiming a version the project does not have.
  await writeConfig(root, { ...config, runtimeVersion: manifest.version });

  log.success(`runtime → ${manifest.version} (${written} file(s) written, ${kept} kept)`);
}
