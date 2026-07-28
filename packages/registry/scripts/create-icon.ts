import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ICONS_DIR } from "../src/locations.js";

/**
 * `pnpm create-icon Bell`
 *
 * Scaffolds the four files an icon needs, wired together and already valid.
 *
 * The templates are opinionated on purpose. Every icon that starts from the
 * same shape stays reviewable at scale, and a contributor's first experience is
 * filling in blanks rather than reverse-engineering conventions from an
 * existing icon they happened to open.
 *
 * The registry, barrels, and website data are NOT updated here — they are
 * derived by `pnpm generate`, which runs over whatever is on disk. There is no
 * list to add yourself to and no step to forget.
 */

const [, , rawName] = process.argv;

if (rawName === undefined || rawName === "") {
  console.error("\n  Usage: pnpm create-icon <ComponentName>\n");
  console.error("  Example: pnpm create-icon Bell\n");
  process.exit(1);
}

if (!/^[A-Z][A-Za-z0-9]*$/.test(rawName)) {
  console.error(`\n  "${rawName}" is not a valid component name.`);
  console.error("  Use PascalCase, e.g. Bell, ArrowRight, FolderOpen.\n");
  process.exit(1);
}

const name = rawName;

/** PascalCase -> kebab-case, matching the check in `validateIcons`. */
const slug = name
  .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
  .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
  .toLowerCase();

const today = new Date().toISOString().slice(0, 10);
const dir = path.join(ICONS_DIR, name);

const pathsTemplate = `import { definePaths, path } from "@rehover/runtime/compiler";

/**
 * ${name}'s anatomy.
 *
 * Declaration order is paint order. Give every piece that needs to move its own
 * part id — the animation spec targets these names, and TypeScript will reject
 * a spec that references one that is not here.
 */
export const paths = definePaths({
  body: path("M4 4h16v16H4z"),
});
`;

const specTemplate = `import { defineAnimation, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

/**
 * How ${name} moves.
 *
 * \`rest\` is usually left empty: the compiler fills it in with the resting
 * value of every property the other states touch, so the icon always knows how
 * to come back.
 */
export default defineAnimation(paths, {
  trigger: "hover",
  reducedMotion: "static",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 8, origin: "center" }),
    },
  },
});
`;

const metadataTemplate = `import type { AuthoredMetadata } from "@rehover/schema";

export const metadata = {
  name: "${name}",
  slug: "${slug}",
  category: "general",
  style: "outline",
  description: "TODO: one sentence, sentence case, no trailing period",
  tags: [],
  aliases: [],
  motionLevel: "subtle",
  featured: false,
  createdAt: "${today}",
} satisfies AuthoredMetadata;
`;

const indexTemplate = `import { defineIcon } from "../../define-icon.js";
import animation from "./animation.spec.js";
import { metadata } from "./metadata.js";
import { paths } from "./paths.js";

export default defineIcon({ metadata, paths, animation });
`;

await mkdir(dir, { recursive: true });

const files: [string, string][] = [
  ["paths.ts", pathsTemplate],
  ["animation.spec.ts", specTemplate],
  ["metadata.ts", metadataTemplate],
  ["index.ts", indexTemplate],
];

for (const [file, contents] of files) {
  // `wx` fails rather than overwriting: re-running this on an existing icon
  // should never silently destroy work.
  await writeFile(path.join(dir, file), contents, { encoding: "utf8", flag: "wx" }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === "EEXIST") {
        console.error(`\n  ${name}/${file} already exists. Nothing was written.\n`);
        process.exit(1);
      }
      throw error;
    },
  );
}

console.log(`\n  Created src/icons/${name}/\n`);
for (const [file] of files) console.log(`    ${file}`);
console.log(`
  Next:
    1. Replace the placeholder path data in paths.ts
    2. Describe the motion in animation.spec.ts
    3. Fill in the description, tags and category in metadata.ts
    4. pnpm generate
`);
