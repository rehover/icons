import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  type RegistryFile,
  type RegistryIcon,
  type RegistryIndex,
  registryIconSchema,
  registryIndexSchema,
} from "@rehover/schema";
import { parseJson } from "../fs/json.js";
import { CliError } from "../ui/log.js";

/**
 * Where icons come from.
 *
 * Three sources behind one interface: the registry bundled into this package
 * (the default), a directory on disk, and an HTTP endpoint. The last two exist
 * for teams running a private mirror and for testing, and they cost almost
 * nothing to support because everything downstream only ever sees this
 * interface.
 */

export interface RegistrySource {
  readonly describe: string;
  index(): Promise<RegistryIndex>;
  icon(slug: string): Promise<RegistryIcon>;
  runtime(): Promise<{ version: string; files: RegistryFile[] }>;
}

/** Shape of the generated `runtime.json`. */
interface RuntimeManifest {
  version: string;
  files: RegistryFile[];
}

/** The registry shipped inside this package, resolved relative to the bundle. */
function bundledRegistryDir(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../registry");
}

async function readJson(file: string, what: string): Promise<unknown> {
  try {
    return parseJson<unknown>(await readFile(file, "utf8"));
  } catch (error) {
    const cause = error as NodeJS.ErrnoException;

    if (cause.code === "ENOENT") {
      throw new CliError(`Could not find ${what}.`, `Looked in ${file}`);
    }

    throw new CliError(`Could not read ${what}: ${cause.message}`);
  }
}

/** A registry laid out as files on disk. */
export function directorySource(dir: string): RegistrySource {
  return {
    describe: dir,

    async index() {
      const raw = await readJson(path.join(dir, "registry.json"), "the registry index");
      return registryIndexSchema.parse(raw);
    },

    async icon(slug) {
      const raw = await readJson(path.join(dir, "icons", `${slug}.json`), `icon "${slug}"`);
      return registryIconSchema.parse(raw);
    },

    async runtime() {
      const raw = await readJson(path.join(dir, "runtime.json"), "the runtime manifest");
      return raw as RuntimeManifest;
    },
  };
}

/** A registry served over HTTP, for private mirrors. */
export function httpSource(baseUrl: string): RegistrySource {
  const base = baseUrl.replace(/\/$/, "");

  const get = async (suffix: string, what: string): Promise<unknown> => {
    const url = `${base}/${suffix}`;
    const response = await fetch(url).catch((error: unknown) => {
      throw new CliError(
        `Could not reach the registry at ${url}`,
        error instanceof Error ? error.message : undefined,
      );
    });

    if (!response.ok) {
      throw new CliError(`Could not fetch ${what} (HTTP ${response.status})`, url);
    }

    return response.json() as Promise<unknown>;
  };

  return {
    describe: base,

    async index() {
      return registryIndexSchema.parse(await get("registry.json", "the registry index"));
    },

    async icon(slug) {
      return registryIconSchema.parse(
        await get(`icons/${slug}.json`, `icon "${slug}"`),
      );
    },

    async runtime() {
      return (await get("runtime.json", "the runtime manifest")) as RuntimeManifest;
    },
  };
}

/**
 * Pick a source from the `--registry` flag.
 *
 * Absent, it is the bundled copy. A URL is fetched; anything else is treated as
 * a path, which is what makes the CLI testable against a fixture and lets a
 * team point at a checked-out mirror.
 */
export function resolveSource(registry: string | undefined): RegistrySource {
  if (registry === undefined) return directorySource(bundledRegistryDir());

  return /^https?:\/\//.test(registry)
    ? httpSource(registry)
    : directorySource(path.resolve(registry));
}
