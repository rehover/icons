import path from "node:path";
import { generate } from "../src/generate.js";
import { loadIcons } from "../src/load.js";
import { PACKAGE_ROOT } from "../src/locations.js";
import { validateIcons } from "../src/validate.js";

/**
 * `pnpm generate`
 *
 * Validates before writing. Generating from a library with known problems would
 * bake those problems into the published registry, where they become someone
 * else's confusing install failure rather than our build failure.
 */

const icons = await loadIcons().catch((error: unknown) => {
  console.error("\n  Failed to load icons\n");
  console.error(`  ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});

const issues = validateIcons(icons);

if (issues.length > 0) {
  console.error(`\n  Refusing to generate: ${issues.length} issue(s)\n`);
  for (const issue of issues) {
    console.error(`  ${issue.icon}: ${issue.message}`);
  }
  console.error("");
  process.exit(1);
}

const result = await generate(icons);

console.log(`\n  Generated ${result.iconCount} icon(s)\n`);
for (const file of result.files) {
  console.log(`  ${path.relative(PACKAGE_ROOT, file).replace(/\\/g, "/")}`);
}
console.log("");
