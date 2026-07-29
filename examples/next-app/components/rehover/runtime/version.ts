// @rehover runtime/version.ts v0.1.0 dc06537b1f471ca09252725bd23693cbece7b497d7cd9bf2548e85a0a56c49fb
/**
 * The vendored runtime's version.
 *
 * When the runtime is copied into a user's project this constant travels with
 * it, and `rehover doctor` compares it against the `runtimeVersion` each
 * installed icon declares. That check is the reason a user can vendor the
 * runtime once and still be told, precisely, when a newly added icon needs a
 * newer one — instead of hitting an inscrutable type error.
 *
 * Kept in its own module so the generator can read it without importing React.
 */
export const RUNTIME_VERSION = "0.1.0";
