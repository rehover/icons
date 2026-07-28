import { createHash } from "node:crypto";
import { formatProvenance } from "@rehover/schema";
import prettier from "prettier";

/**
 * Flattening: four authored files in, one file the user owns out.
 *
 * The repository keeps `paths.ts`, `animation.spec.ts`, `metadata.ts`, and
 * `index.ts` separate because that is what scales to hundreds of icons under
 * review. A consumer wants the opposite — one readable file they can open and
 * edit. This module bridges the two.
 *
 * It emits the authored DSL rather than the compiled IR on purpose. A user who
 * wants their bell to swing further should be able to change `angle: 12` to
 * `angle: 20`, which means the source they receive has to be the source we
 * wrote, not its compiled output.
 */

/** Import specifiers the flattener will fold into the single runtime import. */
const RUNTIME_SPECIFIERS = ["@rehover/runtime/compiler", "@rehover/runtime"];

/** Matches any import statement, including multi-line ones. */
const IMPORT_PATTERN = /^import\s+(?:type\s+)?(?:\{[\s\S]*?\}|[^;]+?)\s+from\s+["'][^"']+["'];?[ \t]*$/gm;

/** Captures the named bindings and source of a single import statement. */
const NAMED_IMPORT_PATTERN = /import\s+\{([\s\S]*?)\}\s+from\s+["']([^"']+)["']/g;

export interface EmitIconOptions {
  /** Icon slug, used in the provenance header. */
  readonly slug: string;
  /** PascalCase component name. */
  readonly componentName: string;
  /** One-line description, used in the file's doc comment. */
  readonly description: string;
  /** Raw contents of the icon's `paths.ts`. */
  readonly pathsSource: string;
  /** Raw contents of the icon's `animation.spec.ts`. */
  readonly specSource: string;
  /** Specifier the emitted file imports the runtime from. */
  readonly runtimeImport: string;
  /** Registry version, recorded in the provenance header. */
  readonly version: string;
}

export interface EmittedIcon {
  /** Complete file contents, provenance header included. */
  readonly content: string;
  /** sha256 of the content below the header. */
  readonly hash: string;
}

/**
 * Collect the runtime bindings an authored file imports.
 *
 * Only imports from the runtime are gathered; anything else is a mistake the
 * validator reports, because an emitted icon must depend on nothing but the
 * runtime and Motion.
 */
function collectRuntimeImports(source: string, file: string): string[] {
  const names: string[] = [];

  for (const match of source.matchAll(NAMED_IMPORT_PATTERN)) {
    const [, bindings, specifier] = match;
    if (bindings === undefined || specifier === undefined) continue;

    // Relative imports between an icon's own files disappear when flattened.
    if (specifier.startsWith(".")) continue;

    if (!RUNTIME_SPECIFIERS.includes(specifier)) {
      throw new Error(
        `${file} imports from "${specifier}". Icon sources may only import from the Rehover runtime — anything else cannot be flattened into a self-contained file.`,
      );
    }

    for (const binding of bindings.split(",")) {
      const name = binding.trim().replace(/^type\s+/, "");
      if (name !== "") names.push(name);
    }
  }

  return names;
}

/** Remove every import statement, leaving the declarations behind. */
function stripImports(source: string): string {
  return source.replace(IMPORT_PATTERN, "").trimStart();
}

/**
 * Rewrite an authored file's export into a local declaration.
 *
 * The conventions enforced here — `export const paths = definePaths(...)` and
 * `export default defineAnimation(...)` — are checked with a clear error rather
 * than assumed, because a silent mismatch would emit a file that does not
 * compile and the failure would surface far from its cause.
 */
function localiseDeclarations(
  pathsSource: string,
  specSource: string,
): { paths: string; animation: string } {
  const PATHS_EXPORT = /export\s+const\s+paths\s*=\s*definePaths\(/;
  const SPEC_EXPORT = /export\s+default\s+defineAnimation\(/;

  // Each pattern is asserted before it is rewritten. Checking the *result*
  // instead would pass on a near miss — `export const animation = ...` already
  // contains `const animation = ...` as a substring — and emit a file that does
  // not compile, with the failure surfacing far from its cause.
  const strippedPaths = stripImports(pathsSource);

  if (!PATHS_EXPORT.test(strippedPaths)) {
    throw new Error(
      "paths.ts must export its anatomy as `export const paths = definePaths({ ... })`",
    );
  }

  const paths = strippedPaths.replace(PATHS_EXPORT, "const paths = definePaths(");

  if (/\bexport\b/.test(paths)) {
    throw new Error(
      "paths.ts must contain exactly one export: `export const paths = definePaths({ ... })`",
    );
  }

  const strippedSpec = stripImports(specSource);

  if (!SPEC_EXPORT.test(strippedSpec)) {
    throw new Error(
      "animation.spec.ts must export its animation as `export default defineAnimation(paths, { ... })`",
    );
  }

  const animation = strippedSpec.replace(
    SPEC_EXPORT,
    "const animation = defineAnimation(",
  );

  if (/\bexport\b/.test(animation)) {
    throw new Error(
      "animation.spec.ts must contain exactly one export: the default `defineAnimation(...)`",
    );
  }

  return { paths, animation };
}

/** Build the single import statement the emitted file needs. */
function buildImport(bindings: readonly string[], specifier: string): string {
  // `createIcon` is always needed; the rest come from what the author used.
  const names = [...new Set(["createIcon", ...bindings])].sort();

  return `import { ${names.join(", ")} } from "${specifier}";`;
}

/**
 * Produce the file a user receives from `npx @rehover/icons add <slug>`.
 */
export async function emitIconSource(options: EmitIconOptions): Promise<EmittedIcon> {
  const bindings = [
    ...collectRuntimeImports(options.pathsSource, "paths.ts"),
    ...collectRuntimeImports(options.specSource, "animation.spec.ts"),
  ];

  const { paths, animation } = localiseDeclarations(
    options.pathsSource,
    options.specSource,
  );

  const body = [
    '"use client";',
    "",
    "/**",
    ` * ${options.componentName} — ${options.description}`,
    " *",
    " * This file is yours. Edit the paths, retune the animation, rename it —",
    " * nothing in Rehover depends on it staying as generated.",
    " *",
    " * Re-running `rehover update` will notice your changes and ask before",
    " * touching them, so edits are safe to make.",
    " */",
    "",
    buildImport(bindings, options.runtimeImport),
    "",
    paths.trim(),
    "",
    animation.trim(),
    "",
    `export const ${options.componentName} = createIcon({`,
    "  paths: paths.ir,",
    "  animation,",
    `  displayName: "${options.componentName}",`,
    "});",
    "",
    `export default ${options.componentName};`,
    "",
  ].join("\n");

  // Formatted here so the registry output is byte-stable across machines and
  // `pnpm generate` produces an empty diff when nothing has actually changed.
  const formatted = await prettier.format(body, {
    parser: "typescript",
    semi: true,
    singleQuote: false,
    trailingComma: "all",
    printWidth: 90,
    tabWidth: 2,
  });

  const hash = createHash("sha256").update(formatted).digest("hex");

  const content = `${formatProvenance({
    id: options.slug,
    version: options.version,
    hash,
  })}\n${formatted}`;

  return { content, hash };
}
