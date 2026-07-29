import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end coverage for the website.
 *
 * Runs against a production build rather than the dev server. The things worth
 * checking here — that icons are in the server-rendered HTML, that pages are
 * genuinely static, that the theme does not flash — are all properties of the
 * production output, and the dev server does not have them.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // A test that only passes locally is worse than no test; `.only` left in a
  // commit should fail CI rather than quietly skipping everything else.
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI === undefined ? 0 : 2,
  reporter: process.env.CI === undefined ? "list" : [["html", { open: "never" }]],

  use: {
    baseURL: "http://127.0.0.1:3210",
    trace: "on-first-retry",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  webServer: {
    // Built from the repository root so Turbo builds the workspace packages
    // this site depends on. Running `next build` alone leaves `@rehover/schema`
    // and `@rehover/runtime` unbuilt, and the failure reads as a missing module
    // rather than a missing build step.
    command: "pnpm --dir ../.. run build && pnpm run start --port 3210",
    url: "http://127.0.0.1:3210",
    reuseExistingServer: process.env.CI === undefined,
    timeout: 240_000,
  },
});
