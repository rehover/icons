import { CommanderError } from "commander";
import { buildProgram } from "./program.js";
import { CliError, log } from "./ui/log.js";

/**
 * Entry point.
 *
 * The only job beyond delegating is deciding how failures look. A missing
 * `rehover.json` is not a crash and must not be presented as one — users judge
 * a tool by what it does when they get something wrong.
 */

const VERSION = "0.1.0";

try {
  await buildProgram({ version: VERSION }).parseAsync(process.argv);
} catch (error) {
  // Commander throws these for `--help` and `--version` too, which are
  // successes wearing an exception's clothing.
  if (error instanceof CommanderError) {
    process.exit(error.exitCode);
  }

  log.blank();

  if (error instanceof CliError) {
    log.error(error.message);
    if (error.hint !== undefined) log.detail(error.hint);
  } else {
    log.error(error instanceof Error ? error.message : String(error));

    // An unexpected failure is a bug in Rehover, and the stack is the only
    // thing that will make it reportable.
    if (error instanceof Error && error.stack !== undefined) {
      log.blank();
      log.detail(error.stack);
    }
  }

  log.blank();
  process.exit(1);
}
