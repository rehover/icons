import path from "node:path";
import type { ProjectConfig, RuntimeMode } from "@rehover/schema";
import prompts from "prompts";
import { writeManagedFile } from "../fs/write.js";
import { ensureDependencies } from "../project/dependencies.js";
import { detectProjectShape } from "../project/detect.js";
import { CONFIG_FILENAME, findProjectRoot, readConfig, writeConfig } from "../project/config.js";
import { resolveSource } from "../registry/source.js";
import { CliError, log } from "../ui/log.js";

/**
 * `rehover init`
 *
 * Sets up a project once so every later command has something unambiguous to
 * read. The one genuinely consequential choice it makes is how the runtime
 * arrives: vendored into the source tree, or installed from npm.
 */

export interface InitOptions {
  cwd: string;
  yes?: boolean;
  runtime?: RuntimeMode;
  iconsDir?: string;
  registry?: string;
  install?: boolean;
  force?: boolean;
}

export async function init(options: InitOptions): Promise<void> {
  const root = await findProjectRoot(options.cwd);
  const existing = await readConfig(root);

  if (existing !== null && options.force !== true) {
    throw new CliError(
      `${CONFIG_FILENAME} already exists.`,
      "Pass --force to reconfigure, or edit the file directly.",
    );
  }

  const shape = await detectProjectShape(root);
  const sourceRelative = path.relative(root, shape.sourceDir).replace(/\\/g, "/");
  const base = sourceRelative === "" ? "components/rehover" : `${sourceRelative}/components/rehover`;

  const defaults = {
    iconsDir: `${base}/icons`,
    runtimeDir: `${base}/runtime`,
  };

  const answers = options.yes === true ? {} : await ask(defaults, shape.alias !== null);

  const iconsDir = options.iconsDir ?? answers.iconsDir ?? defaults.iconsDir;
  const runtimeMode: RuntimeMode = options.runtime ?? answers.runtimeMode ?? "vendor";
  const runtimeDir = iconsDir.replace(/\/icons$/, "/runtime");

  /*
   * Where emitted icons import the runtime from.
   *
   * An alias reads better and survives an icon being moved, so it wins when the
   * project has one. Without it, a relative specifier is used — icons and the
   * runtime are siblings, so `../runtime` always resolves, and emitting an
   * alias the project does not define would break the user's first build.
   */
  const runtimeImport =
    runtimeMode === "package"
      ? "@rehover/runtime"
      : shape.alias !== null
        ? `${shape.alias}${runtimeDir.replace(new RegExp(`^${sourceRelative}/`), "")}`
        : "../runtime";

  const config: ProjectConfig = {
    $schema: "https://rehover.dev/schema/rehover.json",
    runtimeMode,
    iconsDir,
    ...(runtimeMode === "vendor" ? { runtimeDir } : {}),
    runtimeImport,
    // Only recorded when the user asked for a specific registry. Left absent,
    // every command uses the copy bundled into the CLI — no network, no
    // hosting dependency, and the same result on every machine.
    ...(options.registry !== undefined && /^https?:\/\//.test(options.registry)
      ? { registryUrl: options.registry }
      : {}),
    icons: [],
  };

  log.blank();
  log.heading("Setting up Rehover");
  log.blank();

  if (runtimeMode === "vendor") {
    const source = resolveSource(options.registry);
    const runtime = await source.runtime();

    for (const file of runtime.files) {
      const target = path.join(root, runtimeDir, file.path);
      const result = await writeManagedFile(target, file.content, {
        force: options.force ?? false,
      });

      if (result.outcome === "created" || result.outcome === "updated") continue;
      if (result.outcome === "unchanged") continue;

      log.warn(`Kept your version of ${runtimeDir}/${file.path}`);
    }

    config.runtimeVersion = runtime.version;

    log.success(`${runtime.files.length} runtime files → ${runtimeDir}/`);
    log.detail("This code is yours. Edit it freely.");
  } else {
    log.success("Runtime will be used from @rehover/runtime");
  }

  await writeConfig(root, config);
  log.success(CONFIG_FILENAME);

  const required = runtimeMode === "package" ? ["motion", "@rehover/runtime"] : ["motion"];

  log.blank();
  await ensureDependencies(root, required, shape.packageManager, {
    install: options.install ?? true,
  });

  log.blank();
  log.heading("Done");
  log.detail("Add your first icon with: npx @rehover/icons add bell");
  log.blank();
}

/** Interactive configuration. Skipped entirely by `--yes`. */
async function ask(
  defaults: { iconsDir: string },
  hasAlias: boolean,
): Promise<{ iconsDir?: string; runtimeMode?: RuntimeMode }> {
  const response = await prompts(
    [
      {
        type: "text",
        name: "iconsDir",
        message: "Where should icons go?",
        initial: defaults.iconsDir,
      },
      {
        type: "select",
        name: "runtimeMode",
        message: "How should the animation runtime be installed?",
        choices: [
          {
            title: "Copy it into my project",
            description: "You own every line. No Rehover dependency.",
            value: "vendor",
          },
          {
            title: "Install @rehover/runtime",
            description: "Smaller diff, updates come from npm.",
            value: "package",
          },
        ],
        initial: 0,
      },
    ],
    {
      onCancel: () => {
        throw new CliError("Cancelled.");
      },
    },
  );

  if (!hasAlias) {
    log.blank();
    log.info("No tsconfig path alias found — icons will use relative imports.");
  }

  return response as { iconsDir?: string; runtimeMode?: RuntimeMode };
}
