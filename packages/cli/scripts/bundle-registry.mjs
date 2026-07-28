import { cp, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Copy the generated registry into the CLI package before building.
 *
 * The registry ships *inside* the CLI rather than being fetched over HTTP.
 * `npx @rehover/icons add bell` already resolves the latest CLI, so bundling
 * gets the latest icons anyway — while removing a hosting dependency, working
 * offline and in CI, and making every install reproducible for a given CLI
 * version. Teams who need a private mirror use `--registry <url|path>`.
 *
 * The cost is that publishing a new icon means publishing a new CLI. At a few
 * kilobytes per icon that is a trade worth making for not operating a service.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, "../../registry/generated");
const target = path.resolve(here, "../registry");

await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true });

console.log(`bundled registry from ${path.relative(process.cwd(), source)}`);
