import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  defineAnimation,
  definePaths,
  follow,
  path as svgPath,
  swing,
} from "@rehover/runtime/compiler";
import {
  type RegistryIcon,
  type RegistryIndex,
  formatProvenance,
  registryIconSchema,
  registryIndexSchema,
} from "@rehover/schema";

/**
 * A small, genuine registry for tests to install from.
 *
 * Built with the real compiler and validated with the real schemas rather than
 * hand-written JSON. A fixture that cannot itself pass validation would let the
 * CLI tests go green against data the CLI would never actually receive.
 */

const RUNTIME_IMPORT = "@/components/rehover/runtime";
const VERSION = "0.1.0";

const hashOf = (content: string): string =>
  createHash("sha256").update(content).digest("hex");

/** Stamp a body with a provenance header, as the generator would. */
function withProvenance(id: string, body: string): { content: string; hash: string } {
  const hash = hashOf(body);
  return { content: `${formatProvenance({ id, version: VERSION, hash })}\n${body}`, hash };
}

function buildBell(): RegistryIcon {
  const paths = definePaths({
    body: svgPath("M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"),
    clapper: svgPath("M10.3 21a1.94 1.94 0 0 0 3.4 0"),
  });

  const animation = defineAnimation(paths, {
    trigger: "hover",
    states: {
      rest: {},
      active: {
        body: swing({ angle: 12, origin: "top" }),
        clapper: follow("body", { lag: 80, gain: 1.35 }),
      },
    },
  });

  // Shaped like real emitted output — the authored DSL, not the compiled IR —
  // so the retargeting and provenance logic is exercised against something a
  // user would actually receive.
  const body = [
    '"use client";',
    "",
    `import { createIcon, defineAnimation, definePaths, path, swing } from "${RUNTIME_IMPORT}";`,
    "",
    "const paths = definePaths({",
    '  body: path("M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"),',
    "});",
    "",
    "const animation = defineAnimation(paths, {",
    '  trigger: "hover",',
    "  states: {",
    "    rest: {},",
    '    active: { body: swing({ angle: 12, origin: "top" }) },',
    "  },",
    "});",
    "",
    'export const Bell = createIcon({ paths: paths.ir, animation, displayName: "Bell" });',
    "",
  ].join("\n");

  const { content, hash } = withProvenance("bell", body);

  return registryIconSchema.parse({
    metadata: {
      name: "Bell",
      slug: "bell",
      category: "communication",
      style: "outline",
      description: "A bell that swings when you hover it",
      tags: ["notification", "alert"],
      aliases: ["notification"],
      searchTerms: ["alert", "bell", "communication", "notification"],
      motionLevel: "moderate",
      featured: true,
      createdAt: "2026-07-28",
      updatedAt: "2026-07-28",
    },
    paths: paths.ir,
    animation,
    files: [{ path: "Bell.tsx", content, hash, target: "icons" }],
    runtimeImport: RUNTIME_IMPORT,
    dependencies: ["motion"],
    runtimeVersion: VERSION,
  } satisfies RegistryIcon);
}

/** Write a complete registry to `dir`. */
export async function writeFixtureRegistry(dir: string): Promise<void> {
  const bell = buildBell();

  await mkdir(path.join(dir, "icons"), { recursive: true });

  await writeFile(
    path.join(dir, "icons", "bell.json"),
    JSON.stringify(bell, null, 2),
    "utf8",
  );

  const index: RegistryIndex = registryIndexSchema.parse({
    version: 1,
    generatedAt: "2026-07-28T00:00:00.000Z",
    runtimeVersion: VERSION,
    icons: [
      {
        name: bell.metadata.name,
        slug: bell.metadata.slug,
        category: bell.metadata.category,
        style: bell.metadata.style,
        description: bell.metadata.description,
        tags: bell.metadata.tags,
        aliases: bell.metadata.aliases,
        searchTerms: bell.metadata.searchTerms,
        motionLevel: bell.metadata.motionLevel,
        featured: bell.metadata.featured,
      },
    ],
  } satisfies RegistryIndex);

  await writeFile(path.join(dir, "registry.json"), JSON.stringify(index, null, 2), "utf8");

  const runtimeFiles = [
    { path: "index.ts", body: 'export * from "./types/index.js";\n' },
    { path: "types/index.ts", body: "export const REST_STATE = \"rest\";\n" },
  ].map(({ path: filePath, body }) => {
    const { content, hash } = withProvenance(`runtime/${filePath}`, body);
    return { path: filePath, content, hash, target: "runtime" as const };
  });

  await writeFile(
    path.join(dir, "runtime.json"),
    JSON.stringify({ version: VERSION, files: runtimeFiles }, null, 2),
    "utf8",
  );
}

/** A minimal project for the CLI to operate on. */
export async function writeFixtureProject(dir: string): Promise<void> {
  await mkdir(path.join(dir, "src"), { recursive: true });

  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "fixture-app", version: "1.0.0", dependencies: { motion: "^12.0.0" } }, null, 2),
    "utf8",
  );

  await writeFile(
    path.join(dir, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }, null, 2),
    "utf8",
  );
}
