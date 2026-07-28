import "server-only";

import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import {
  type RegistryIcon,
  type RegistryIndex,
  registryIconSchema,
  registryIndexSchema,
} from "@rehover/schema";
import { cache } from "react";

/**
 * Reading the generated registry.
 *
 * The site consumes exactly the artifact the CLI consumes — the generated JSON,
 * not the TypeScript sources behind it. That keeps one contract instead of two,
 * and it means the website is a genuine consumer of the registry rather than a
 * privileged insider that might work when a real install would not.
 *
 * Marked `server-only` so this can never be pulled into a client bundle. Every
 * page here is statically rendered, so all of it runs at build time; what
 * reaches the browser is only what a component explicitly passes as props. At
 * three icons that distinction is academic. At five hundred it is the
 * difference between a fast page and a megabyte of JSON nobody asked for.
 */

/**
 * Locate the generated registry by walking up from the working directory.
 *
 * Deliberately not `require.resolve("@rehover/registry/…")`: Turbopack rewrites
 * that call to its own numeric module id at build time, so it returns a number
 * and every path operation downstream fails with a type error that names
 * neither the package nor this file. Bundlers own `require`; a filesystem walk
 * is plain Node and means what it says.
 */
function findGeneratedDir(): string {
  let current = process.cwd();

  for (;;) {
    const candidate = path.join(current, "packages", "registry", "generated");
    if (existsSync(candidate)) return candidate;

    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }

  throw new Error(
    "Could not find packages/registry/generated. Run `pnpm generate` before building the site.",
  );
}

const GENERATED_DIR = findGeneratedDir();

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, "utf8")) as unknown;
}

/**
 * The registry index: metadata for every icon, no geometry or animation.
 *
 * `cache()` dedupes this across the many components that need it during a
 * single render pass.
 */
export const getRegistryIndex = cache(async (): Promise<RegistryIndex> => {
  return registryIndexSchema.parse(await readJson(path.join(GENERATED_DIR, "registry.json")));
});

/** One icon's complete document, including its compiled animation and source. */
export const getIcon = cache(async (slug: string): Promise<RegistryIcon | null> => {
  try {
    return registryIconSchema.parse(
      await readJson(path.join(GENERATED_DIR, "icons", `${slug}.json`)),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
});

/** Every icon document. Used by the browser grid and `generateStaticParams`. */
export const getAllIcons = cache(async (): Promise<RegistryIcon[]> => {
  const index = await getRegistryIndex();

  const icons = await Promise.all(index.icons.map((entry) => getIcon(entry.slug)));

  return icons.filter((icon): icon is RegistryIcon => icon !== null);
});

/** Slugs, for static generation. */
export const getIconSlugs = cache(async (): Promise<string[]> => {
  const entries = await readdir(path.join(GENERATED_DIR, "icons")).catch(() => []);

  return entries
    .filter((entry) => entry.endsWith(".json"))
    .map((entry) => entry.replace(/\.json$/, ""));
});

/** The runtime version the current registry was built against. */
export const getRuntimeVersion = cache(async (): Promise<string> => {
  return (await getRegistryIndex()).runtimeVersion;
});
