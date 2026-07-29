import { describe, expect, it } from "vitest";
import { parseJsonc, stripJsonComments } from "./jsonc.js";

/**
 * These exist because the regex version of this passed every test I wrote for
 * it and still broke alias detection on every real Next.js project.
 */

describe("stripJsonComments", () => {
  it("removes line comments", () => {
    expect(parseJsonc<{ a: number }>('{ "a": 1 } // trailing')).toEqual({ a: 1 });
  });

  it("removes block comments", () => {
    expect(parseJsonc<{ a: number }>('{ /* note */ "a": 1 }')).toEqual({ a: 1 });
  });

  it("removes trailing commas", () => {
    expect(parseJsonc<{ a: number[] }>('{ "a": [1, 2,], }')).toEqual({ a: [1, 2] });
  });

  it("does not treat a path alias as a block comment", () => {
    // The alias below opens what looks like a block comment, and the include
    // glob closes it. A regex-based stripper deletes everything in between,
    // which is the whole of compilerOptions in an ordinary Next.js config.
    const tsconfig = `{
      "compilerOptions": { "paths": { "@/*": ["./src/*"] } },
      "include": ["**/*.ts", "**/*.tsx"]
    }`;

    expect(
      parseJsonc<{ compilerOptions: { paths: Record<string, string[]> } }>(tsconfig)
        ?.compilerOptions.paths,
    ).toEqual({ "@/*": ["./src/*"] });
  });

  it("leaves comment-like text inside strings alone", () => {
    const source = '{ "url": "https://example.com//path", "glob": "a/*/b" }';

    expect(parseJsonc<{ url: string; glob: string }>(source)).toEqual({
      url: "https://example.com//path",
      glob: "a/*/b",
    });
  });

  it("handles escaped quotes inside strings", () => {
    expect(parseJsonc<{ a: string }>('{ "a": "he said \\"hi\\" // not a comment" }')).toEqual(
      { a: 'he said "hi" // not a comment' },
    );
  });

  it("preserves newlines so positions stay roughly honest", () => {
    expect(stripJsonComments("{\n/* a\nb */\n}").split("\n")).toHaveLength(4);
  });

  it("returns null for genuinely malformed input rather than throwing", () => {
    expect(parseJsonc("{ not json")).toBeNull();
  });
});
