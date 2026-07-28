/**
 * Compilation failures.
 *
 * Icon specs are compiled at module load, so these throw where the author can
 * see them. The message carries the state and part that caused the problem
 * because "invalid animation" is useless when an icon has six parts.
 */
export class RehoverCompileError extends Error {
  override readonly name = "RehoverCompileError";

  constructor(
    message: string,
    readonly context: { state?: string; part?: string } = {},
  ) {
    const where = [
      context.state === undefined ? null : `state "${context.state}"`,
      context.part === undefined ? null : `part "${context.part}"`,
    ]
      .filter((part): part is string => part !== null)
      .join(", ");

    super(where === "" ? message : `${message} (in ${where})`);
  }
}
