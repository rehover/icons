import { loadIcons } from "../src/load.js";
import { validateIcons } from "../src/validate.js";

/**
 * `pnpm validate-icons`
 *
 * Loading an icon already runs its metadata through the schema and its spec
 * through the compiler, so a malformed icon fails before this script's own
 * checks even begin. That is intentional: the earliest possible failure is the
 * one with the most useful stack trace.
 */

const icons = await loadIcons().catch((error: unknown) => {
  console.error("\n  Failed to load icons\n");
  console.error(`  ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});

const issues = validateIcons(icons);

if (issues.length === 0) {
  console.log(`\n  ${icons.length} icon(s) validated. No issues.\n`);
  process.exit(0);
}

console.error(`\n  ${issues.length} issue(s) found\n`);

for (const issue of issues) {
  console.error(`  ${issue.icon}: ${issue.message}`);
}

console.error("");
process.exit(1);
