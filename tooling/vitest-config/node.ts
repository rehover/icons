import { defineConfig } from "vitest/config";

/**
 * Config for pure-logic packages (schema, compiler, CLI).
 *
 * These deliberately run without a DOM: the spec -> IR compiler is a pure
 * function over plain data, and keeping it testable in a bare Node environment
 * is a design constraint, not an accident. If a test here needs a DOM, the code
 * under test has probably drifted into the wrong layer.
 */
export const nodeConfig = defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    passWithNoTests: true,
  },
});

export default nodeConfig;
