import { RUNTIME_VERSION } from "@rehover/runtime/compiler";
import { REST_STATE } from "@rehover/schema";
import { validateGeometry } from "./geometry.js";
import type { LoadedIcon } from "./load.js";

/**
 * Cross-icon and whole-library checks.
 *
 * Per-icon correctness is already guaranteed earlier: the schema validates
 * metadata, the compiler validates the animation, and TypeScript validates that
 * animated parts exist. What is left is everything that can only be seen by
 * looking at more than one icon at a time — and those are precisely the
 * problems that appear once a library is large enough that nobody reviews it as
 * a whole any more.
 */

export interface ValidationIssue {
  /** Icon the issue belongs to, or `registry` for library-wide problems. */
  readonly icon: string;
  readonly message: string;
}

/** Convert PascalCase to the kebab-case slug it should have. */
function expectedSlug(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/** Run every check across the loaded library. */
export function validateIcons(icons: readonly LoadedIcon[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const slugs = new Map<string, string>();
  const aliases = new Map<string, string>();

  for (const icon of icons) {
    const { metadata, paths, animation } = icon.definition;
    const label = icon.dirName;

    // The directory name is the component name. A mismatch means imports and
    // file paths disagree, which the flattener would silently paper over.
    if (metadata.name !== icon.dirName) {
      issues.push({
        icon: label,
        message: `directory is "${icon.dirName}" but metadata.name is "${metadata.name}" — they must match`,
      });
    }

    if (metadata.slug !== expectedSlug(metadata.name)) {
      issues.push({
        icon: label,
        message: `slug "${metadata.slug}" does not match name "${metadata.name}" (expected "${expectedSlug(metadata.name)}")`,
      });
    }

    const previous = slugs.get(metadata.slug);
    if (previous !== undefined) {
      issues.push({
        icon: label,
        message: `slug "${metadata.slug}" is already used by ${previous}`,
      });
    }
    slugs.set(metadata.slug, label);

    // An alias colliding with another icon's slug makes `add <alias>`
    // ambiguous, and the CLI has no good way to guess which was meant.
    for (const alias of metadata.aliases) {
      if (slugs.has(alias) && slugs.get(alias) !== label) {
        issues.push({
          icon: label,
          message: `alias "${alias}" collides with the slug of ${slugs.get(alias)}`,
        });
      }

      const owner = aliases.get(alias);
      if (owner !== undefined && owner !== label) {
        issues.push({
          icon: label,
          message: `alias "${alias}" is already used by ${owner}`,
        });
      }
      aliases.set(alias, label);
    }

    // The scaffolder writes placeholder text so a new icon is valid enough to
    // generate immediately. That convenience only works if shipping the
    // placeholder is impossible.
    if (/^TODO\b/i.test(metadata.description)) {
      issues.push({ icon: label, message: "description is still the scaffold placeholder" });
    }

    for (const issue of validateGeometry(paths)) {
      issues.push({ icon: label, message: `part "${issue.part}": ${issue.message}` });
    }

    // A part that is drawn but never moves in any state. Legitimate for a
    // static backdrop, but far more often an animation that was never written.
    const animated = new Set(Object.keys(animation.parts));
    const inert = Object.keys(paths).filter((id) => !animated.has(id));

    if (inert.length > 0) {
      issues.push({
        icon: label,
        message: `part(s) drawn but never animated: ${inert.join(", ")} — intentional, or a missing gesture?`,
      });
    }

    const nonRest = animation.states.filter((state) => state !== REST_STATE);
    if (nonRest.length === 0) {
      issues.push({ icon: label, message: "declares no state beyond rest" });
    }
  }

  return issues;
}

/** Version stamped into every generated registry document. */
export const REGISTRY_RUNTIME_VERSION = RUNTIME_VERSION;
