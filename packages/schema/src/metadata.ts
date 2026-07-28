import { z } from "zod";

/**
 * Descriptive data about an icon: everything the website search, the CLI
 * `search`/`list` commands, and the docs pages need, and nothing the renderer
 * needs. Metadata never affects motion.
 */

/** URL- and filename-safe identifier. The CLI's primary key: `add bell`. */
export const slugSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slugs must be lowercase kebab-case");

export type Slug = z.infer<typeof slugSchema>;

/** PascalCase React component name, e.g. `Bell`. */
export const componentNameSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(/^[A-Z][A-Za-z0-9]*$/, "Component names must be PascalCase");

/**
 * Top-level grouping, used for website navigation.
 *
 * A closed enum rather than a free string: with 500 icons, free-form categories
 * reliably drift into "Communication", "communications", and "Comms".
 * Adding a category is a deliberate one-line change here.
 */
export const categorySchema = z.enum([
  "general",
  "communication",
  "media",
  "files",
  "navigation",
  "commerce",
  "development",
  "weather",
  "social",
  "system",
]);

export type Category = z.infer<typeof categorySchema>;

/**
 * Visual style. Only `outline` exists today; the field is present so the filled
 * icons and logos on the roadmap slot in without a metadata migration.
 */
export const iconStyleSchema = z.enum(["outline", "filled"]);

export type IconStyle = z.infer<typeof iconStyleSchema>;

/**
 * How assertive the motion is.
 *
 * Surfaced in the browser as a filter, because a design system picking icons
 * for a dense toolbar wants `subtle` and a marketing page wants `expressive`.
 */
export const motionLevelSchema = z.enum(["subtle", "moderate", "expressive"]);

export type MotionLevel = z.infer<typeof motionLevelSchema>;

/** ISO-8601 date, `YYYY-MM-DD`. Generated, never hand-typed. */
const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

export const iconMetadataSchema = z.object({
  /** PascalCase component name. Must match the source folder name. */
  name: componentNameSchema,
  slug: slugSchema,
  category: categorySchema,
  style: iconStyleSchema,
  /** One sentence, sentence case, no trailing period. Shown on the icon page. */
  description: z.string().min(8).max(160),
  /** Curated, human-chosen keywords. Deduplicated and lowercased by the generator. */
  tags: z.array(z.string().min(1).max(32)).max(24),
  /** Alternative names users might reach for: `trash` for `Delete`. */
  aliases: z.array(slugSchema).max(12),
  /**
   * Generated union of name, slug, tags, and aliases used to back search.
   * Written by `pnpm generate`; hand edits are overwritten.
   */
  searchTerms: z.array(z.string().min(1)).max(64),
  motionLevel: motionLevelSchema,
  /** Promoted on the homepage and at the top of the browser. */
  featured: z.boolean(),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});

export type IconMetadata = z.infer<typeof iconMetadataSchema>;

/**
 * The subset an icon author actually writes in `metadata.ts`.
 *
 * `searchTerms` and `updatedAt` are derived, and `style` defaults to outline —
 * excluding them here means the generator owns them and authors cannot put them
 * out of sync.
 */
export const authoredMetadataSchema = iconMetadataSchema
  .omit({ searchTerms: true, updatedAt: true })
  .extend({ style: iconStyleSchema.default("outline") });

export type AuthoredMetadata = z.input<typeof authoredMetadataSchema>;
