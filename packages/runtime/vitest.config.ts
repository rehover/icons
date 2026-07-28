import base from "@rehover/vitest-config/react";
import { defineConfig, mergeConfig } from "vitest/config";

export default mergeConfig(
  base,
  defineConfig({ test: { setupFiles: ["./vitest.setup.ts"] } }),
);
