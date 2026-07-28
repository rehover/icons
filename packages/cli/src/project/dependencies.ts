import { spawn } from "node:child_process";
import path from "node:path";
import { readJsonFile } from "../fs/json.js";
import { type PackageManager, installCommand } from "./detect.js";
import { CliError, log } from "../ui/log.js";

/**
 * Making sure the packages an icon imports are actually installed.
 *
 * Icons import Motion. A user who copies one into a project without it gets a
 * module-not-found error pointing at a file they have never opened, which is a
 * bad enough experience to be worth solving properly.
 */

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** Read the declared dependencies of a project, in any of the three fields. */
export async function readDeclaredDependencies(root: string): Promise<Set<string>> {
  const parsed = await readJsonFile<PackageJson>(path.join(root, "package.json")).catch(
    () => null,
  );

  if (parsed === null) return new Set();

  return new Set([
    ...Object.keys(parsed.dependencies ?? {}),
    ...Object.keys(parsed.devDependencies ?? {}),
    ...Object.keys(parsed.peerDependencies ?? {}),
  ]);
}

/** Which of `required` the project does not already declare. */
export async function missingDependencies(
  root: string,
  required: readonly string[],
): Promise<string[]> {
  const declared = await readDeclaredDependencies(root);

  return required.filter((name) => !declared.has(name));
}

/** Run the package manager, streaming its output through. */
async function run(command: string, root: string): Promise<void> {
  const [bin, ...args] = command.split(" ");

  if (bin === undefined) throw new CliError(`Malformed install command: ${command}`);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, {
      cwd: root,
      stdio: "inherit",
      // Package managers on Windows are batch shims, which cannot be executed
      // without a shell.
      shell: process.platform === "win32",
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new CliError(`\`${command}\` exited with code ${code ?? "unknown"}`));
    });
  });
}

/**
 * Install anything missing.
 *
 * @param install When false, the user is told what to run instead. Respecting
 *   this matters in CI and in repos where dependency changes go through review.
 */
export async function ensureDependencies(
  root: string,
  packages: readonly string[],
  manager: PackageManager,
  { install }: { install: boolean },
): Promise<void> {
  const missing = await missingDependencies(root, packages);
  if (missing.length === 0) return;

  const command = installCommand(manager, missing);

  if (!install) {
    log.warn(`Missing ${missing.join(", ")}`);
    log.detail(`Install with: ${command}`);
    return;
  }

  log.info(`Installing ${missing.join(", ")}`);
  log.blank();

  await run(command, root);
}
