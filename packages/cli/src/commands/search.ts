import type { RegistryIndexEntry } from "@rehover/schema";
import pc from "picocolors";
import { resolveSource } from "../registry/source.js";
import { log } from "../ui/log.js";

/**
 * `rehover search bell`
 *
 * Ranked substring search over the generated search terms.
 *
 * Deliberately not fuzzy. Fuzzy matching on a set this small produces confident
 * nonsense — every query matches something — and a user who mistypes is better
 * served by an honest "no results" than by being shown an unrelated icon with a
 * plausible score.
 */

export interface SearchOptions {
  registry?: string;
  json?: boolean;
  limit?: number;
}

/** Higher is better. Zero means no match. */
function score(icon: RegistryIndexEntry, needle: string): number {
  if (icon.slug === needle || icon.name.toLowerCase() === needle) return 100;
  if (icon.aliases.includes(needle)) return 90;
  if (icon.slug.startsWith(needle)) return 80;
  if (icon.tags.includes(needle)) return 70;
  if (icon.searchTerms.some((term) => term.startsWith(needle))) return 60;
  if (icon.searchTerms.some((term) => term.includes(needle))) return 40;
  if (icon.description.toLowerCase().includes(needle)) return 20;

  return 0;
}

export async function search(query: string, options: SearchOptions): Promise<void> {
  const source = resolveSource(options.registry);
  const index = await source.index();
  const needle = query.trim().toLowerCase();

  const results = index.icons
    .map((icon) => ({ icon, score: score(icon, needle) }))
    .filter((result) => result.score > 0)
    // Ties broken alphabetically so repeated searches are stable — an ordering
    // that shuffles between runs makes a list feel untrustworthy.
    .sort((a, b) => b.score - a.score || a.icon.slug.localeCompare(b.icon.slug))
    .slice(0, options.limit ?? 20);

  if (options.json === true) {
    console.log(JSON.stringify(results.map((result) => result.icon), null, 2));
    return;
  }

  log.blank();

  if (results.length === 0) {
    log.info(`No icons match "${query}".`);
    log.detail("Run `npx @rehover/icons list` to browse everything.");
    log.blank();
    return;
  }

  for (const { icon } of results) {
    log.info(`${pc.cyan(icon.slug.padEnd(20))} ${icon.description}`);

    if (icon.aliases.length > 0) {
      log.detail(`also: ${icon.aliases.join(", ")}`);
    }
  }

  log.blank();
  log.detail(`${results.length} result(s).`);
  log.blank();
}
