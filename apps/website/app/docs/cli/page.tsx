import type { Metadata } from "next";
import { CommandLine } from "@/components/copy-button";
import { DocsHeader, Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "CLI reference",
  description: "Every Rehover command: init, add, list, search, and validate.",
};

const COMMANDS = [
  {
    name: "init",
    summary: "Set up Rehover in the current project.",
    example: "npx @rehover/icons init",
    flags: [
      ["--yes", "Accept the defaults without prompting."],
      ["--runtime <mode>", "vendor (copy the runtime in) or package (install it)."],
      ["--icons-dir <path>", "Where icons should be written."],
      ["--no-install", "Do not install missing dependencies."],
      ["--force", "Reconfigure even if rehover.json already exists."],
      ["--registry <source>", "A URL or directory to install from instead."],
    ],
    notes:
      "Detects your source layout and tsconfig path alias so emitted icons import the runtime the way the rest of your project imports things. Without an alias it falls back to a relative import, which always resolves.",
  },
  {
    name: "add",
    summary: "Copy one or more icons into the project.",
    example: "npx @rehover/icons add bell heart folder",
    flags: [
      ["--overwrite", "Replace icons you have edited."],
      ["--no-install", "Do not install missing dependencies."],
      ["--registry <source>", "A URL or directory to install from instead."],
    ],
    notes:
      "Resolves every requested icon before writing anything, so a typo in the third name cannot leave the project half-updated. Icons can be named by slug, component name, or alias. Files you have edited are never overwritten without --overwrite.",
  },
  {
    name: "list",
    summary: "List every available icon, grouped by category.",
    example: "npx @rehover/icons list --category files",
    flags: [
      ["--category <name>", "Show only one category."],
      ["--json", "Machine-readable output."],
    ],
    notes: "Reads only the registry index, so it stays instant as the set grows.",
  },
  {
    name: "search",
    summary: "Find an icon by name, tag, or alias.",
    example: "npx @rehover/icons search notification",
    flags: [
      ["--limit <n>", "Maximum results, default 20."],
      ["--json", "Machine-readable output."],
    ],
    notes:
      "Ranked substring matching, not fuzzy. Fuzzy search over a small set produces confident nonsense; an honest no-result is more useful.",
  },
  {
    name: "validate",
    summary: "Check that the project's setup is coherent.",
    example: "npx @rehover/icons validate",
    flags: [["--registry <source>", "A URL or directory to check against."]],
    notes:
      "Catches drift: icons listed in config whose files were deleted, a vendored runtime older than the icons importing it, a missing motion dependency. Local edits are reported as a note rather than a problem — they are the point.",
  },
] as const;

export default function CliDocsPage() {
  return (
    <>
      <DocsHeader
        title="CLI reference"
        lead="Five commands. The registry ships inside the CLI, so everything works offline."
      />

      <Prose>
        <p>
          There is nothing to install globally. <code>npx</code> resolves the latest
          version each time, and that version carries the icons with it — no service to be
          up, no network call during an install, and the same result on every machine for
          a given CLI version.
        </p>
        <p>
          Teams running a private mirror can point any command at it with{" "}
          <code>--registry</code>, which accepts a URL or a directory.
        </p>
      </Prose>

      <div className="mt-12 space-y-12">
        {COMMANDS.map((command) => (
          <section key={command.name}>
            <h2 className="font-mono text-lg font-semibold">{command.name}</h2>
            <p className="mt-1.5 text-muted">{command.summary}</p>

            <div className="mt-4 max-w-2xl">
              <CommandLine command={command.example} />
            </div>

            <dl className="mt-5 max-w-2xl space-y-2">
              {command.flags.map(([flag, description]) => (
                <div key={flag} className="flex flex-col gap-1 sm:flex-row sm:gap-4">
                  <dt className="font-mono text-xs text-ink sm:w-52 sm:shrink-0">
                    {flag}
                  </dt>
                  <dd className="text-sm text-muted">{description}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
              {command.notes}
            </p>
          </section>
        ))}
      </div>
    </>
  );
}
