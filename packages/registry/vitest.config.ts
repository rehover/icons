import base from "@rehover/vitest-config/react";
import { defineConfig, mergeConfig } from "vitest/config";

/**
 * jsdom rather than node, because `icons.test.tsx` renders every icon in the
 * registry. The generation pipeline itself is pure and would be happy in node;
 * proving the icons actually render is worth the slower environment.
 */
export default mergeConfig(
  base,
  defineConfig({ test: { setupFiles: ["./vitest.setup.ts"] } }),
);
