import pc from "picocolors";

/**
 * Terminal output.
 *
 * Every message goes through here so tone and spacing stay consistent, and so
 * tests can assert on behaviour without matching stray `console.log` calls
 * scattered through the commands.
 */

export const log = {
  /** A blank line. Used deliberately — output should breathe. */
  blank(): void {
    console.log("");
  },

  info(message: string): void {
    console.log(`  ${message}`);
  },

  /** Something was created or changed. */
  success(message: string): void {
    console.log(`  ${pc.green("+")} ${message}`);
  },

  /** Something was deliberately left alone. */
  skip(message: string): void {
    console.log(`  ${pc.dim("·")} ${pc.dim(message)}`);
  },

  warn(message: string): void {
    console.log(`  ${pc.yellow("!")} ${message}`);
  },

  error(message: string): void {
    console.error(`  ${pc.red("×")} ${message}`);
  },

  /** A section heading. */
  heading(message: string): void {
    console.log(`  ${pc.bold(message)}`);
  },

  /** Secondary detail, indented under whatever preceded it. */
  detail(message: string): void {
    console.log(`    ${pc.dim(message)}`);
  },
};

/**
 * An error whose message is already written for a human.
 *
 * The top-level handler prints these plainly and exits, with no stack trace —
 * "you haven't run init yet" is not a crash and should not look like one.
 */
export class CliError extends Error {
  override readonly name = "CliError";

  constructor(
    message: string,
    /** Optional next step, printed underneath. */
    readonly hint?: string,
  ) {
    super(message);
  }
}
