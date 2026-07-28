import pc from "picocolors";
import { resolveSource } from "../registry/source.js";
import { log } from "../ui/log.js";

/**
 * `rehover list`
 *
 * Shows what is available. Reads only the registry index, never the per-icon
 * documents, so it stays instant as the library grows.
 */

export interface ListOptions {
  registry?: string;
  category?: string;
  json?: boolean;
}

export async function list(options: ListOptions): Promise<void> {
  const source = resolveSource(options.registry);
  const index = await source.index();

  const icons =
    options.category === undefined
      ? index.icons
      : index.icons.filter((icon) => icon.category === options.category);

  if (options.json === true) {
    // Raw stdout rather than the `log` helpers: this output is meant to be
    // piped into something, so it must carry no decoration.
    console.log(JSON.stringify(icons, null, 2));
    return;
  }

  log.blank();

  if (icons.length === 0) {
    log.info(
      options.category === undefined
        ? "The registry is empty."
        : `No icons in category "${options.category}".`,
    );
    log.blank();
    return;
  }

  const byCategory = new Map<string, typeof icons>();

  for (const icon of icons) {
    byCategory.set(icon.category, [...(byCategory.get(icon.category) ?? []), icon]);
  }

  for (const category of [...byCategory.keys()].sort()) {
    log.heading(category);

    for (const icon of byCategory.get(category) ?? []) {
      const badge = icon.featured ? pc.yellow(" ★") : "";
      log.info(`${pc.cyan(icon.slug.padEnd(20))} ${icon.description}${badge}`);
    }

    log.blank();
  }

  log.detail(`${icons.length} icon(s). Add one with: npx @rehover/icons add <slug>`);
  log.blank();
}
