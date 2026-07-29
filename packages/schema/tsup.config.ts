import { defineConfig } from "tsup";

export default defineConfig((options) => ({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  /*
   * Never clean in watch mode.
   *
   * Turbo starts every `dev` task in parallel, and consumers resolve this
   * package through `exports` to `dist/index.js`. Deleting the directory on
   * each rebuild opens a window in which that file does not exist, and anything
   * resolving it right then fails hard — the CLI bundles this package, so
   * `pnpm dev` died with "Could not resolve @rehover/schema" before the
   * watcher had written a single byte.
   *
   * Stale output can survive a rename this way. That is the correct trade:
   * `build` still cleans, so nothing stale reaches a release.
   */
  clean: !options.watch,
  treeshake: true,
  sourcemap: true,
}));
