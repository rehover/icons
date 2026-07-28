import { describe, expect, it } from "vitest";
import { formatProvenance, parseProvenance, stripProvenance } from "./provenance.js";

/**
 * The provenance header is what makes vendoring safe. If `parseProvenance` ever
 * disagrees with `formatProvenance`, `update` starts either clobbering user
 * edits or refusing to update anything — so the round trip is tested directly.
 */

const HASH = "a".repeat(64);

describe("provenance headers", () => {
  it("round trips", () => {
    const provenance = { id: "bell", version: "0.1.0", hash: HASH };

    expect(parseProvenance(formatProvenance(provenance))).toEqual(provenance);
  });

  it("is a single line comment valid in both .ts and .tsx", () => {
    const header = formatProvenance({ id: "bell", version: "0.1.0", hash: HASH });

    expect(header.startsWith("//")).toBe(true);
    expect(header).not.toContain("\n");
  });

  it("parses a header sitting above real file content", () => {
    const source = [
      formatProvenance({ id: "bell", version: "0.1.0", hash: HASH }),
      '"use client";',
      "export const Bell = 1;",
    ].join("\n");

    expect(parseProvenance(source)?.id).toBe("bell");
  });

  it("returns null for a file the user wrote themselves", () => {
    expect(parseProvenance('"use client";\nexport const Bell = 1;')).toBeNull();
  });

  it("returns null for a lookalike comment", () => {
    expect(parseProvenance("// @rehover bell v0.1.0 not-a-hash")).toBeNull();
  });

  it("returns null for an empty file", () => {
    expect(parseProvenance("")).toBeNull();
  });

  it("strips the header so hashing covers only the body", () => {
    const body = '"use client";\nexport const Bell = 1;\n';
    const source = `${formatProvenance({ id: "bell", version: "0.1.0", hash: HASH })}\n${body}`;

    // A header cannot cover itself, so the hash must be taken over the rest.
    expect(stripProvenance(source)).toBe(body);
  });

  it("leaves a file without a header untouched when stripping", () => {
    const source = "export const Bell = 1;";

    expect(stripProvenance(source)).toBe(source);
  });
});
