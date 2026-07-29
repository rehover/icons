import { describe, expect, it } from "vitest";
import { collectRuntimeFiles } from "./vendor.js";

/**
 * The vendored runtime has to work in someone else's project, which is a
 * stricter bar than working in this one.
 */

describe("collectRuntimeFiles", () => {
  it("emits the runtime source", async () => {
    const files = await collectRuntimeFiles();

    expect(files.length).toBeGreaterThan(0);
    expect(files.map((file) => file.path)).toContain("index.ts");
    expect(files.every((file) => file.target === "runtime")).toBe(true);
  });

  it("ships no test files", async () => {
    const files = await collectRuntimeFiles();

    expect(files.filter((file) => /\.test\.tsx?$/.test(file.path))).toEqual([]);
  });

  it("drops .js extensions from relative imports", async () => {
    const files = await collectRuntimeFiles();

    // TypeScript maps `./compiler.js` to `./compiler.ts` under bundler
    // resolution, so a typecheck over the vendored tree passes. Turbopack,
    // Vite, and webpack all look for a file literally called `compiler.js` and
    // fail the build. Only the bundlers' view matters to a user.
    const offenders = files.filter((file) =>
      /(?:from|import)\s*["']\.[^"']*\.js["']/.test(file.content),
    );

    expect(offenders.map((file) => file.path)).toEqual([]);
  });

  it("imports nothing a user's project would not already have", async () => {
    const files = await collectRuntimeFiles();

    const bare = new Set<string>();
    for (const file of files) {
      for (const match of file.content.matchAll(/from\s*["']([^."'][^"']*)["']/g)) {
        if (match[1] !== undefined) bare.add(match[1]);
      }
    }

    expect([...bare].sort()).toEqual(["motion/react", "react"]);
  });

  it("carries a provenance header on every file", async () => {
    const files = await collectRuntimeFiles();

    expect(files.every((file) => file.content.startsWith("// @rehover runtime/"))).toBe(
      true,
    );
  });

  it("contains no byte-order marks", async () => {
    const files = await collectRuntimeFiles();

    expect(files.filter((file) => file.content.includes("﻿"))).toEqual([]);
  });
});
