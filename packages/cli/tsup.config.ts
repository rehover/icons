import { type Options, defineConfig } from "tsup";

export default defineConfig((options): Options => ({
  entry: { bin: "src/bin.ts" },
  format: ["esm"],
  dts: false,
  // Consistent with the library packages: watch mode leaves the previous
  // output in place so nothing ever resolves an absent `dist/bin.js`.
  clean: !options.watch,
  treeshake: true,
  // No sourcemap. It is 445KB against a 172KB bundle, and `npx` re-downloads
  // this package far more often than anyone debugs it — the repository is
  // public, so a contributor chasing a stack trace can build locally.
  sourcemap: false,
  // Bundled rather than left as bare imports: `npx` users get one file with no
  // resolution surprises, and the workspace-internal packages have no published
  // counterpart to resolve against anyway.
  noExternal: ["@rehover/schema", "@rehover/runtime"],
  banner: { js: "#!/usr/bin/env node" },
}));
