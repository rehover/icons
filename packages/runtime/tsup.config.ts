import { type Options, defineConfig } from "tsup";

const shared = {
  format: ["esm"],
  dts: true,
  treeshake: true,
  sourcemap: true,
  external: ["react", "react-dom", "motion"],
} satisfies Options;

/**
 * Two separate builds rather than one with two entries.
 *
 * The client entry needs a `"use client"` directive, reapplied afterwards by
 * `scripts/prepend-use-client.mjs` — bundlers strip module-level directives and
 * tsup's `banner` does not survive its ESM pipeline. Without it, consumers
 * could not import an icon into a Server Component.
 *
 * The compiler entry must NOT have one: it is imported by Node scripts (the
 * generator, the validator, the CLI), and marking it as a client boundary would
 * be a lie that bundlers act on. Since the directive is applied per file after
 * the fact, the two builds are kept separate so they never share a chunk.
 */
export default defineConfig((options) => [
  {
    ...shared,
    entry: { index: "src/index.ts" },
    /*
     * Cleaning in watch mode removes `dist/index.js` on every rebuild, and
     * everything downstream resolves this package through `exports` to exactly
     * that path. The gap is short but real: `pnpm dev` failed outright because
     * the CLI's bundler looked during it.
     */
    clean: !options.watch,
    /*
     * The directive is reapplied here rather than in the `build` script so it
     * survives watch rebuilds too. Under the old arrangement `pnpm dev` served
     * an `index.js` with no `"use client"` on it, which is a different module
     * from the one `pnpm build` produces — the kind of difference that only
     * shows up as an inexplicable Server Component error.
     */
    onSuccess: "node scripts/prepend-use-client.mjs",
  },
  {
    ...shared,
    entry: { compiler: "src/compiler.ts", types: "src/types/index.ts" },
    // Must not clean: the client build above writes to the same directory.
    clean: false,
  },
]);
