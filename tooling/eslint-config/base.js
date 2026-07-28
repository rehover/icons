import js from "@eslint/js";
import tseslint from "typescript-eslint";

/**
 * Shared flat config for every TypeScript package in the workspace.
 *
 * The `no-explicit-any` rule is an error rather than a warning on purpose:
 * the whole point of the IR is that every value crossing a package boundary
 * has a checked shape.
 */
export default tseslint.config(
  { ignores: ["dist/**", ".next/**", ".turbo/**", "generated/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // TypeScript already resolves every identifier, and it does so with the
    // project's real lib and types configuration. `no-undef` on top of that
    // adds nothing but false positives, which is why typescript-eslint
    // recommends turning it off for TS files.
    files: ["**/*.ts", "**/*.tsx", "**/*.mts"],
    rules: { "no-undef": "off" },
  },
  {
    // Plain JS build scripts get no such analysis, so they declare their
    // environment explicitly.
    files: ["**/scripts/**/*.{js,mjs,cjs}", "**/*.config.{js,mjs,cjs}"],
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
      },
    },
  },
);
