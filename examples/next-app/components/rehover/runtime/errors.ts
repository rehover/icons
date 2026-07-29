// @rehover runtime/errors.ts v0.1.0 49994950445f71406b5bb5734a6434671fd0411187ee1a97e17c7c537ba9b19a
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
