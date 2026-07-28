import {
  type AnimationIr,
  type AuthoredMetadata,
  type IconMetadata,
  type PathsIr,
  authoredMetadataSchema,
} from "@rehover/schema";
import type { Paths } from "@rehover/runtime/compiler";

/**
 * The seam between an icon's four source files and everything downstream.
 *
 * An icon's `index.ts` is one call to this. It performs no work beyond
 * validation and derivation, which is why the per-icon file stays trivial and
 * why adding an icon cannot introduce behaviour.
 */

/** A fully assembled icon, ready for the generator. */
export interface IconDefinition {
  readonly metadata: IconMetadata;
  readonly paths: PathsIr;
  readonly animation: AnimationIr;
}

/**
 * Derive the search index for an icon.
 *
 * Owned by the generator rather than by authors: hand-maintained search terms
 * drift out of sync with names and tags immediately, and a stale search index
 * is worse than none because it fails silently.
 */
function deriveSearchTerms(metadata: AuthoredMetadata): string[] {
  const terms = [
    metadata.name,
    metadata.slug,
    ...metadata.tags,
    ...metadata.aliases,
    metadata.category,
  ];

  return [...new Set(terms.map((term) => term.toLowerCase()))].sort();
}

/**
 * Assemble an icon from its parts.
 *
 * ```ts
 * export default defineIcon({ metadata, paths, animation });
 * ```
 *
 * @param input.updatedAt Injected by the generator from git history where
 *   available; falls back to today so a freshly scaffolded icon is valid.
 */
export function defineIcon(input: {
  metadata: AuthoredMetadata;
  paths: Paths<string>;
  animation: AnimationIr;
  updatedAt?: string;
}): IconDefinition {
  const authored = authoredMetadataSchema.parse(input.metadata);

  const declared = new Set(input.paths.ids);
  const animated = Object.keys(input.animation.parts);

  // The compiler already rejects animating an undeclared part. This is the
  // other direction: a part that is drawn but never moves in any state. That is
  // usually an authoring oversight rather than a deliberate choice, and it is
  // invisible in review once an icon has more than two or three parts.
  const inert = [...declared].filter((id) => !animated.includes(id));
  if (inert.length === declared.size) {
    throw new Error(
      `Icon "${authored.slug}" has no animated parts. Declared: ${[...declared].join(", ")}`,
    );
  }

  return {
    metadata: {
      ...authored,
      searchTerms: deriveSearchTerms(authored),
      updatedAt: input.updatedAt ?? authored.createdAt,
    },
    paths: input.paths.ir,
    animation: input.animation,
  };
}
