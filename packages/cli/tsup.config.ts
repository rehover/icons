import { type Options, defineConfig } from "tsup";

export default defineConfig({
  entry: { bin: "src/bin.ts" },
  format: ["esm"],
  dts: false,
  clean: true,
  treeshake: true,
  sourcemap: true,
  // Bundled rather than left as bare imports: `npx` users get one file with no
  // resolution surprises, and the workspace-internal packages have no published
  // counterpart to resolve against anyway.
  noExternal: ["@rehover/schema", "@rehover/runtime"],
  banner: { js: "#!/usr/bin/env node" },
} satisfies Options);
