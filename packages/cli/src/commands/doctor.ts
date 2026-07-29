import path from "node:path";
import pc from "picocolors";
import { findProjectRoot, requireConfig } from "../project/config.js";
import { missingDependencies } from "../project/dependencies.js";
import { inspectProject, inspectRuntime } from "../project/inspect.js";
import { resolveSource } from "../registry/source.js";
import { log } from "../ui/log.js";

/**
 * `rehover doctor`
 *
 * A report, not a gate. `validate` answers "is this project broken?" with an
 * exit code you can put in CI; `doctor` answers "what is actually going on in
 * here?" for a human who is about to change something.
 *
 * The distinction matters because the most interesting states are not errors.
 * An icon you have edited and a runtime three versions behind are both entirely
 * legitimate — they are just things you should know before running `update`.
 */

export interface DoctorOptions {
  cwd: string;
  registry?: string;
}

const STATUS_LABEL = {
  clean: pc.green("up to date"),
  outdated: pc.yellow("update available"),
  modified: pc.cyan("edited by you"),
  missing: pc.red("file missing"),
} as const;

export async function doctor(options: DoctorOptions): Promise<boolean> {
  const root = await findProjectRoot(options.cwd);
  const config = await requireConfig(root);
  const source = resolveSource(options.registry ?? config.registryUrl);

  const index = await source.index();
  const icons = await inspectProject(root, config, index.runtimeVersion);
  const runtime = await inspectRuntime(root, config);

  log.blank();
  log.heading("Project");
  log.detail(`root          ${root}`);
  log.detail(`icons         ${config.iconsDir}`);
  log.detail(`runtime       ${config.runtimeMode}${config.runtimeDir === undefined ? "" : ` → ${config.runtimeDir}`}`);
  log.detail(`registry      ${source.describe}`);

  log.blank();
  log.heading(`Icons (${icons.length})`);

  if (icons.length === 0) {
    log.detail("None installed yet. Try: npx @rehover/icons add bell");
  }

  for (const icon of icons) {
    const location =
      icon.file === null
        ? ""
        : pc.dim(` ${path.relative(root, icon.file).replace(/\\/g, "/")}`);

    log.info(`${icon.slug.padEnd(18)} ${STATUS_LABEL[icon.status]}${location}`);

    if (icon.status === "outdated") {
      log.detail(`installed ${icon.version ?? "unknown"}, registry ships ${index.runtimeVersion}`);
    }
  }

  log.blank();
  log.heading("Runtime");

  if (config.runtimeMode === "package") {
    log.detail("Installed from npm as @rehover/runtime.");
  } else if (!runtime.present) {
    log.error(`Not found at ${config.runtimeDir ?? "(unset)"}`);
    log.detail("Run: npx @rehover/icons init --force");
  } else {
    log.detail(`version       ${runtime.version ?? "unknown"}`);

    if (runtime.version !== null && runtime.version !== index.runtimeVersion) {
      log.warn(`Registry ships ${index.runtimeVersion}. Run \`update --runtime\` to catch up.`);
    }

    if (runtime.modifiedFiles.length > 0) {
      log.detail(`edited        ${runtime.modifiedFiles.length} file(s)`);
      for (const file of runtime.modifiedFiles) log.detail(`  ${file}`);
      log.detail("These will not be replaced automatically.");
    }
  }

  const missing = await missingDependencies(root, ["motion"]);

  log.blank();
  log.heading("Dependencies");
  if (missing.length === 0) {
    log.detail("motion        present");
  } else {
    log.error(`Missing: ${missing.join(", ")}`);
  }

  // Only genuinely broken states fail. Edits and pending updates are
  // information, and exiting non-zero on them would make `doctor` useless in a
  // pre-commit hook — which is exactly where people would want to run it.
  const broken =
    missing.length > 0 ||
    !runtime.present ||
    icons.some((icon) => icon.status === "missing");

  const outdated = icons.filter((icon) => icon.status === "outdated").length;

  log.blank();
  if (broken) {
    log.error("Something needs fixing above.");
  } else if (outdated > 0) {
    log.info(`${outdated} icon(s) can be updated. Run: npx @rehover/icons update`);
  } else {
    log.info("Everything looks healthy.");
  }
  log.blank();

  return !broken;
}
