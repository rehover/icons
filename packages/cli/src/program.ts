import { Command } from "commander";
import type { RuntimeMode } from "@rehover/schema";
import { add } from "./commands/add.js";
import { doctor } from "./commands/doctor.js";
import { init } from "./commands/init.js";
import { list } from "./commands/list.js";
import { search } from "./commands/search.js";
import { update } from "./commands/update.js";
import { validate } from "./commands/validate.js";
import { CliError } from "./ui/log.js";

/**
 * Command wiring.
 *
 * Kept separate from the entry point so tests can build and run the program
 * in-process, without spawning a shell.
 */

/** Injected rather than imported so tests do not depend on the built bundle. */
export interface ProgramContext {
  readonly version: string;
}

function parseRuntimeMode(value: string): RuntimeMode {
  if (value !== "vendor" && value !== "package") {
    throw new CliError(`--runtime must be "vendor" or "package", not "${value}"`);
  }

  return value;
}

export function buildProgram({ version }: ProgramContext): Command {
  const program = new Command();

  program
    .name("rehover")
    .description("Beautiful animated icons for React. Copy them into your project.")
    .version(version)
    // Thrown rather than exited so the single handler in `bin.ts` owns how
    // failures are printed, including for argument errors.
    .exitOverride()
    .showHelpAfterError();

  const registryOption = [
    "--registry <source>",
    "URL or directory of an alternative registry",
  ] as const;

  program
    .command("init")
    .description("Set up Rehover in this project")
    .option("-y, --yes", "accept the defaults without prompting")
    .option("--runtime <mode>", "vendor | package", parseRuntimeMode)
    .option("--icons-dir <path>", "where icons should be written")
    .option("--no-install", "do not install missing dependencies")
    .option("--force", "reconfigure even if rehover.json already exists")
    .option(...registryOption)
    .action(async (options: Record<string, unknown>) => {
      await init({ cwd: process.cwd(), ...options } as Parameters<typeof init>[0]);
    });

  program
    .command("add")
    .description("Copy one or more icons into your project")
    .argument("<icons...>", "icon slugs, e.g. bell heart folder")
    .option("--overwrite", "replace icons you have edited")
    .option("--no-install", "do not install missing dependencies")
    .option(...registryOption)
    .action(async (icons: string[], options: Record<string, unknown>) => {
      await add(icons, { cwd: process.cwd(), ...options } as Parameters<typeof add>[1]);
    });

  program
    .command("list")
    .description("List every available icon")
    .option("--category <name>", "only show one category")
    .option("--json", "machine-readable output")
    .option(...registryOption)
    .action(async (options: Record<string, unknown>) => {
      await list(options as Parameters<typeof list>[0]);
    });

  program
    .command("search")
    .description("Search for an icon")
    .argument("<query>", "what to look for")
    .option("--limit <n>", "maximum results", (value: string) => Number(value))
    .option("--json", "machine-readable output")
    .option(...registryOption)
    .action(async (query: string, options: Record<string, unknown>) => {
      await search(query, options as Parameters<typeof search>[1]);
    });

  program
    .command("validate")
    .description("Check that this project's Rehover setup is coherent")
    .option(...registryOption)
    .action(async (options: Record<string, unknown>) => {
      const ok = await validate({
        cwd: process.cwd(),
        ...options,
      } as Parameters<typeof validate>[0]);

      if (!ok) process.exitCode = 1;
    });

  program
    .command("update")
    .description("Bring installed icons up to what the registry ships")
    .argument("[icons...]", "specific icons; omit for everything installed")
    .option("--runtime", "also refresh the vendored runtime")
    .option("--force", "replace icons you have edited")
    .option("--dry-run", "report what would change without writing")
    .option(...registryOption)
    .action(async (icons: string[], options: Record<string, unknown>) => {
      await update(icons, {
        cwd: process.cwd(),
        ...options,
      } as Parameters<typeof update>[1]);
    });

  program
    .command("doctor")
    .description("Report the state of this project's Rehover setup")
    .option(...registryOption)
    .action(async (options: Record<string, unknown>) => {
      const ok = await doctor({
        cwd: process.cwd(),
        ...options,
      } as Parameters<typeof doctor>[0]);

      if (!ok) process.exitCode = 1;
    });

  return program;
}
