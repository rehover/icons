import { readdir } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { build } from "./generate.js";
import type { LoadedIcon } from "./load.js";
import { GENERATED_DIR } from "./locations.js";

/**
 * The generated registry is committed, and regenerating it starts by deleting
 * it. That ordering matters more than it looks: for a while the wipe happened
 * first, so any failure in between — an icon with a type error was enough —
 * removed every artifact and rebuilt nothing. The damage then surfaced as
 * `unknown` types in an unrelated test file, pointing nowhere near the cause.
 *
 * These assert the invariant that prevents it: everything capable of throwing
 * happens in `build`, which touches no files. Nothing is deleted until the
 * complete artifact set exists in memory.
 */

/** A LoadedIcon whose source text `emitIconSource` cannot flatten. */
function unbuildableIcon(): LoadedIcon {
  return {
    dir: "/nowhere/Broken",
    dirName: "Broken",
    definition: {
      metadata: {
        name: "Broken",
        slug: "broken",
        category: "general",
        style: "outline",
        description: "An icon that cannot be flattened",
        tags: [],
        aliases: [],
        searchTerms: [],
        motionLevel: "subtle",
        featured: false,
        createdAt: "2026-07-28",
        updatedAt: "2026-07-28",
      },
      paths: {},
      animation: { version: 1, trigger: "hover", reducedMotion: "static", parts: {} },
    } as unknown as LoadedIcon["definition"],
    pathsSource: "this is not a paths module",
    specSource: "nor is this a spec module",
  };
}

describe("build", () => {
  it("rejects a source it cannot flatten", async () => {
    await expect(build([unbuildableIcon()])).rejects.toThrow();
  });

  it("leaves the generated directory untouched when it fails", async () => {
    const before = await readdir(GENERATED_DIR);

    await build([unbuildableIcon()]).catch(() => undefined);

    // The real assertion is structural — `build` has no filesystem writes at
    // all — but reading the directory catches a future refactor that moves the
    // wipe back ahead of the work.
    expect(await readdir(GENERATED_DIR)).toEqual(before);
    expect(before).toContain("registry.json");
  });

  it("produces every artifact before returning", async () => {
    const { artifacts } = await build([]);
    const names = artifacts.map((artifact) => artifact.file);

    expect(names.some((file) => file.endsWith("registry.json"))).toBe(true);
    expect(names.some((file) => file.endsWith("index.ts"))).toBe(true);
    expect(names.some((file) => file.endsWith("runtime.json"))).toBe(true);
  });
});
