import { defineConfig } from "vitest/config";

/** Config for packages that render React components under test. */
export const reactConfig = defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    passWithNoTests: true,
  },
});

export default reactConfig;
