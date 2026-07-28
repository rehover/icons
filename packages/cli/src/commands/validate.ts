import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseProvenance } from "@rehover/schema";
import { findProjectRoot, requireConfig } from "../project/config.js";
import { missingDependencies } from "../project/dependencies.js";
import { isUnmodified } from "../registry/retarget.js";
import { resolveSource } from "../registry/source.js";
import { log } from "../ui/log.js";

/**
 * `rehover validate`
 *
 * Checks that what `rehover.json` claims about a project is actually true.
 *
 * The failure this exists to catch is drift: a config that lists icons whose
 * files were deleted, a vendored runtime older than the icons that import it, a
 * project that never installed Motion. None of these break loudly — they break
 * at build time, in someone else's terminal, with an error that does not
 * mention Rehover.
 *
 * Reporting an edited icon as a *finding* rather than a problem is deliberate.
 * Editing your icons is the entire point of the project; this only tells you
 * which ones will not be updated automatically.
 */

export interface ValidateOptions {
  cwd: string;
  registry?: string;
}

interface Finding {
  readonly level: "error" | "warn" | "note";
  readonly message: string;
  readonly hint?: string;
}

export async function validate(options: ValidateOptions): Promise<boolean> {
  const root = await findProjectRoot(options.cwd);
  const config = await requireConfig(root);

  const findings: Finding[] = [];
  let checked = 0;
  let edited = 0;

  for (const slug of config.icons) {
    // The component filename is the PascalCase name, which the config does not
    // store — so the directory is scanned for whichever file claims this slug.
    const file = await findIconFile(root, config.iconsDir, slug);

    if (file === null) {
      findings.push({
        level: "error",
        message: `${slug} is listed in rehover.json but no file was found`,
        hint: `Run: npx @rehover/icons add ${slug}`,
      });
      continue;
    }

    checked += 1;

    const source = await readFile(file, "utf8");

    if (!isUnmodified(source)) {
      edited += 1;
      findings.push({
        level: "note",
        message: `${slug} has local edits — it will not be updated automatically`,
      });
    }
  }

  if (config.runtimeMode === "vendor") {
    const runtimeDir = config.runtimeDir;

    if (runtimeDir === undefined) {
      findings.push({
        level: "error",
        message: "runtimeMode is `vendor` but no runtimeDir is configured",
      });
    } else {
      const entry = path.join(root, runtimeDir, "index.ts");

      try {
        await readFile(entry, "utf8");
      } catch {
        findings.push({
          level: "error",
          message: `The vendored runtime is missing from ${runtimeDir}/`,
          hint: "Run: npx @rehover/icons init --force",
        });
      }
    }

    // An icon compiled against a newer runtime than the one installed produces
    // a type error that names neither. Saying so plainly here is much kinder.
    const source = resolveSource(options.registry ?? config.registryUrl);
    const index = await source.index().catch(() => null);

    if (index !== null && config.runtimeVersion !== undefined) {
      if (index.runtimeVersion !== config.runtimeVersion) {
        findings.push({
          level: "warn",
          message: `Vendored runtime is ${config.runtimeVersion}; the registry ships ${index.runtimeVersion}`,
          hint: "Run: npx @rehover/icons init --force",
        });
      }
    }
  }

  const missing = await missingDependencies(root, ["motion"]);
  for (const name of missing) {
    findings.push({
      level: "error",
      message: `${name} is not installed, but every icon imports it`,
    });
  }

  report(findings, { checked, edited, total: config.icons.length });

  return !findings.some((finding) => finding.level === "error");
}

/** Locate the file that carries a given slug's provenance header. */
async function findIconFile(
  root: string,
  iconsDir: string,
  slug: string,
): Promise<string | null> {
  const { readdir } = await import("node:fs/promises");
  const dir = path.join(root, iconsDir);

  let entries: string[];

  try {
    entries = await readdir(dir);
  } catch {
    return null;
  }

  for (const entry of entries) {
    if (!entry.endsWith(".tsx")) continue;

    const file = path.join(dir, entry);
    const provenance = parseProvenance(await readFile(file, "utf8"));

    if (provenance?.id === slug) return file;
  }

  return null;
}

function report(
  findings: readonly Finding[],
  counts: { checked: number; edited: number; total: number },
): void {
  log.blank();

  const errors = findings.filter((f) => f.level === "error");
  const warnings = findings.filter((f) => f.level === "warn");
  const notes = findings.filter((f) => f.level === "note");

  for (const finding of [...errors, ...warnings, ...notes]) {
    if (finding.level === "error") log.error(finding.message);
    else if (finding.level === "warn") log.warn(finding.message);
    else log.skip(finding.message);

    if (finding.hint !== undefined) log.detail(finding.hint);
  }

  if (findings.length > 0) log.blank();

  if (errors.length === 0) {
    log.heading(`${counts.checked}/${counts.total} icon(s) in good shape`);
    if (counts.edited > 0) {
      log.detail(`${counts.edited} with local edits, which is fine — they are yours.`);
    }
  } else {
    log.heading(`${errors.length} problem(s) found`);
  }

  log.blank();
}
