import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { type ProjectConfig, projectConfigSchema } from "@rehover/schema";
import { parseJson } from "../fs/json.js";
import { CliError } from "../ui/log.js";

/**
 * The project's `rehover.json`.
 *
 * Records the decisions `init` made — where icons go, whether the runtime is
 * vendored, which icons are installed — so every later command behaves the same
 * way without re-guessing. Guessing is fine once; guessing differently on the
 * second run is how tools acquire a reputation for being unpredictable.
 */

export const CONFIG_FILENAME = "rehover.json";

/**
 * Walk up from `cwd` looking for a project root.
 *
 * An existing `rehover.json` wins over `package.json`, so running `add` from a
 * subdirectory of a monorepo package finds that package rather than the repo
 * root.
 */
export async function findProjectRoot(cwd: string): Promise<string> {
  let current = path.resolve(cwd);

  for (;;) {
    for (const marker of [CONFIG_FILENAME, "package.json"]) {
      try {
        await readFile(path.join(current, marker), "utf8");
        return current;
      } catch {
        // Keep looking.
      }
    }

    const parent = path.dirname(current);
    if (parent === current) {
      throw new CliError(
        "Could not find a project here.",
        "Run this from inside a project with a package.json.",
      );
    }
    current = parent;
  }
}

export function configPath(root: string): string {
  return path.join(root, CONFIG_FILENAME);
}

/** Read the config, or `null` when the project has not been initialised. */
export async function readConfig(root: string): Promise<ProjectConfig | null> {
  let raw: string;

  try {
    raw = await readFile(configPath(root), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }

  try {
    return projectConfigSchema.parse(parseJson<unknown>(raw));
  } catch (error) {
    throw new CliError(
      `${CONFIG_FILENAME} is not valid.`,
      error instanceof Error ? error.message : undefined,
    );
  }
}

/** Read the config, failing with a useful nudge when it is missing. */
export async function requireConfig(root: string): Promise<ProjectConfig> {
  const config = await readConfig(root);

  if (config === null) {
    throw new CliError(
      "This project has not been set up for Rehover yet.",
      "Run `npx @rehover/icons init` first.",
    );
  }

  return config;
}

export async function writeConfig(root: string, config: ProjectConfig): Promise<void> {
  // Icons are sorted so adding one produces a one-line diff rather than a
  // reshuffle, and so two developers adding icons independently do not conflict
  // over ordering.
  const ordered: ProjectConfig = { ...config, icons: [...new Set(config.icons)].sort() };

  await writeFile(configPath(root), `${JSON.stringify(ordered, null, 2)}\n`, "utf8");
}
