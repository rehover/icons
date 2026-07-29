import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { stripBom } from "../fs/json.js";
import { parseJsonc } from "../fs/jsonc.js";

/**
 * Working out what kind of project this is.
 *
 * Every guess here is a default a user can override, never a decision made on
 * their behalf. The goal is that `init --yes` lands in the right place for the
 * common layouts without anyone having to think about it.
 */

export interface ProjectShape {
  /** `src` when the project keeps source there, otherwise the root. */
  readonly sourceDir: string;
  /**
   * The alias prefix that resolves to `sourceDir`, e.g. `@/`.
   *
   * Read from tsconfig `paths` rather than assumed. Emitting `@/components/...`
   * into a project without that alias produces an import error at the user's
   * first build, which is a miserable first impression.
   */
  readonly alias: string | null;
  readonly packageManager: PackageManager;
}

export type PackageManager = "pnpm" | "yarn" | "bun" | "npm";

async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

/**
 * Detect the package manager from its lockfile, defaulting to npm.
 *
 * Walks upward, because in a monorepo the lockfile sits at the workspace root
 * while the project being installed into is a package several levels down.
 * Checking only the immediate directory reports npm for every pnpm workspace,
 * and then tells the user to run a command that would corrupt their install.
 */
export async function detectPackageManager(root: string): Promise<PackageManager> {
  const lockfiles: [string, PackageManager][] = [
    ["pnpm-lock.yaml", "pnpm"],
    ["yarn.lock", "yarn"],
    ["bun.lockb", "bun"],
    ["package-lock.json", "npm"],
  ];

  let current = path.resolve(root);

  for (;;) {
    for (const [file, manager] of lockfiles) {
      if (await exists(path.join(current, file))) return manager;
    }

    const parent = path.dirname(current);
    if (parent === current) return "npm";
    current = parent;
  }
}

/**
 * Read the first tsconfig path alias that maps to the project root or `src`.
 *
 * Deliberately forgiving: tsconfig files are frequently extended, commented,
 * and hand-edited. A failure to parse means "no alias detected", not a crash —
 * the user is asked instead.
 */
async function detectAlias(root: string, sourceDir: string): Promise<string | null> {
  for (const name of ["tsconfig.json", "jsconfig.json"]) {
    let raw: string;

    try {
      raw = await readFile(path.join(root, name), "utf8");
    } catch {
      continue;
    }

    const parsed = parseJsonc<{ compilerOptions?: { paths?: Record<string, string[]> } }>(
      stripBom(raw),
    );

    if (parsed === null) continue;

    const paths = parsed.compilerOptions?.paths;
    if (paths === undefined) continue;

    const relativeSource = path.relative(root, sourceDir).replace(/\\/g, "/");

    for (const [pattern, targets] of Object.entries(paths)) {
      if (!pattern.endsWith("/*")) continue;

      const target = targets[0];
      if (target === undefined) continue;

      /*
       * Strip the leading `./` and the trailing `*`, then compare directories.
       *
       * The trailing wildcard has to be removed before the slash, not after it.
       * A project without a `src` directory maps its alias to `"./*"`, and
       * stripping a slash-plus-wildcard leaves a bare wildcard rather than the
       * empty string that would match the root. The mismatch is invisible —
       * detection just returns null and the project falls back to relative
       * imports, which still work, so nothing breaks loudly enough to notice.
       */
      const normalised = target
        .replace(/^\.\//, "")
        .replace(/\*$/, "")
        .replace(/\/$/, "");

      if (normalised === relativeSource) return pattern.slice(0, -1);
    }
  }

  return null;
}

/** Inspect a project root. */
export async function detectProjectShape(root: string): Promise<ProjectShape> {
  const hasSrc = await exists(path.join(root, "src"));
  const sourceDir = hasSrc ? path.join(root, "src") : root;

  return {
    sourceDir,
    alias: await detectAlias(root, sourceDir),
    packageManager: await detectPackageManager(root),
  };
}

/** The command that installs a dependency with a given package manager. */
export function installCommand(
  manager: PackageManager,
  packages: readonly string[],
): string {
  const list = packages.join(" ");

  switch (manager) {
    case "pnpm":
      return `pnpm add ${list}`;
    case "yarn":
      return `yarn add ${list}`;
    case "bun":
      return `bun add ${list}`;
    case "npm":
      return `npm install ${list}`;
  }
}
