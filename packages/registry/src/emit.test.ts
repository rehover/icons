import { parseProvenance, stripProvenance } from "@rehover/schema";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { emitIconSource } from "./emit.js";

/**
 * Flattening is the one place in the pipeline that manipulates source text
 * rather than structured data, which makes it the place most worth pinning
 * down. The conventions it relies on are enforced with explicit errors, and
 * those errors are tested alongside the happy path — a silent mismatch would
 * emit a file that does not compile, and the failure would surface far from
 * its cause.
 */

const PATHS_SOURCE = `import { definePaths, path } from "@rehover/runtime/compiler";

/** Bell's anatomy. */
export const paths = definePaths({
  body: path("M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"),
  clapper: path("M10.3 21a1.94 1.94 0 0 0 3.4 0"),
});
`;

const SPEC_SOURCE = `import { defineAnimation, follow, swing } from "@rehover/runtime/compiler";
import { paths } from "./paths.js";

export default defineAnimation(paths, {
  trigger: "hover",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 12, origin: "top" }),
      clapper: follow("body", { lag: 80, gain: 1.35 }),
    },
  },
});
`;

const emit = (overrides: Partial<Parameters<typeof emitIconSource>[0]> = {}) =>
  emitIconSource({
    slug: "bell",
    componentName: "Bell",
    description: "A bell that swings when you hover it",
    pathsSource: PATHS_SOURCE,
    specSource: SPEC_SOURCE,
    runtimeImport: "@/components/rehover/runtime",
    version: "0.1.0",
    ...overrides,
  });

describe("emitIconSource", () => {
  it("produces a self-contained client component", async () => {
    const { content } = await emit();

    expect(content).toContain('"use client"');
    expect(content).toContain("export const Bell = createIcon(");
    expect(content).toContain("export default Bell;");
  });

  it("collapses every runtime import into one statement", async () => {
    const { content } = await emit();

    const imports = [...content.matchAll(/^import /gm)];
    expect(imports).toHaveLength(1);
    expect(content).toContain('from "@/components/rehover/runtime"');
  });

  it("imports exactly the bindings the sources used, plus createIcon", async () => {
    const { content } = await emit();

    const match = /import \{([^}]*)\}/.exec(content);
    // Prettier wraps the list across lines once it exceeds the print width,
    // leaving a trailing comma — so empties are dropped rather than counted.
    const names = (match?.[1] ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "");

    expect(names).toEqual([
      "createIcon",
      "defineAnimation",
      "definePaths",
      "follow",
      "path",
      "swing",
    ]);
  });

  it("emits the authored DSL rather than the compiled IR", async () => {
    const { content } = await emit();

    // The whole point of source ownership: a user should be able to change
    // `angle: 12` to `angle: 20`, which is only possible if they receive the
    // gesture calls rather than the keyframes those compile to.
    expect(content).toContain("swing({ angle: 12, origin: \"top\" })");
    expect(content).toContain('follow("body", { lag: 80, gain: 1.35 })');
    expect(content).not.toContain("keyframes:");
  });

  it("drops the relative import between an icon's own files", async () => {
    const { content } = await emit();

    expect(content).not.toContain("./paths.js");
  });

  it("rewrites both exports into local declarations", async () => {
    const { content } = await emit();

    expect(content).toContain("const paths = definePaths(");
    expect(content).toContain("const animation = defineAnimation(paths,");
    expect(content).not.toContain("export default defineAnimation");
  });

  it("writes a provenance header whose hash covers the body", async () => {
    const { content, hash } = await emit();

    const provenance = parseProvenance(content);
    expect(provenance).toMatchObject({ id: "bell", version: "0.1.0", hash });

    // `update` rehashes files on disk to decide whether a user has edited
    // them. If this ever disagreed, it would either clobber their work or
    // refuse to update anything.
    const recomputed = createHash("sha256")
      .update(stripProvenance(content))
      .digest("hex");

    expect(recomputed).toBe(hash);
  });

  it("is byte-stable across runs", async () => {
    const [a, b] = await Promise.all([emit(), emit()]);

    expect(a.content).toBe(b.content);
  });

  it("honours a custom runtime import path", async () => {
    const { content } = await emit({ runtimeImport: "~/lib/rehover" });

    expect(content).toContain('from "~/lib/rehover"');
  });

  it("rejects an icon importing anything outside the runtime", async () => {
    await expect(
      emit({
        pathsSource: `import { clsx } from "clsx";\n${PATHS_SOURCE}`,
      }),
    ).rejects.toThrow(/may only import from the Rehover runtime/);
  });

  it("rejects paths.ts that does not use the expected export shape", async () => {
    await expect(
      emit({ pathsSource: "export const shapes = definePaths({});" }),
    ).rejects.toThrow(/export const paths = definePaths/);
  });

  it("rejects paths.ts carrying a second export that would be lost", async () => {
    await expect(
      emit({ pathsSource: `${PATHS_SOURCE}\nexport const extra = 1;` }),
    ).rejects.toThrow(/exactly one export/);
  });

  it("rejects a spec that is not a default-exported defineAnimation", async () => {
    await expect(
      emit({ specSource: "export const animation = defineAnimation(paths, {});" }),
    ).rejects.toThrow(/export default defineAnimation/);
  });
});
