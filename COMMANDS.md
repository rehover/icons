# Commands

Everything you can run in this repository, what it actually does, and when you'd
reach for it.

All commands are run from the repository root unless stated otherwise.

---

## First time

```bash
pnpm install
```

Requires **Node 20.9+** and **pnpm 10** (pinned in `packageManager`, so
`corepack enable` will pick the right version automatically).

You do not need to build anything by hand. Every task declares its dependencies
in `turbo.json`, so Turbo builds what it needs before running.

---

## Running the website

```bash
pnpm dev
```

This is the one to use day to day. It starts **five watchers at once**:

| Task                        | What it does                                           |
| --------------------------- | ------------------------------------------------------ |
| `@rehover/website`          | The Next.js site — the icon browser and docs           |
| `@rehover/example-next-app` | A real consumer app, icons installed by the actual CLI |
| `@rehover/runtime`          | Rebuilds the animation runtime on save                 |
| `@rehover/schema`           | Rebuilds the Zod schemas on save                       |
| `@rehover/icons` (CLI)      | Rebuilds `dist/bin.js` on save                         |

Both Next.js apps ask for port 3000 and one of them will lose, so watch the
output for the real URL. Which one wins is not stable between runs:

```
@rehover/example-next-app:dev: - Local: http://localhost:3000
@rehover/website:dev: ⚠ Port 3000 is in use, using available port 3001 instead
```

If `pnpm dev` exits immediately instead, see
[Troubleshooting](#troubleshooting) — it is usually a leftover dev server from a
previous run.

### Just the website

```bash
pnpm turbo run dev --filter=@rehover/website
```

Turbo still builds `@rehover/runtime` and `@rehover/schema` first, so the site
works — you just don't get live rebuilds when you edit them.

> Avoid `pnpm --filter @rehover/website run dev`. That bypasses Turbo entirely
> and runs `next dev` against whatever happens to be in the runtime's `dist/`,
> which on a fresh clone is nothing.

### Production build of the site

```bash
pnpm build
pnpm --filter @rehover/website run start
```

---

## Root scripts

| Command                | What it does                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `pnpm dev`             | Starts every watcher and both apps (above).                                          |
| `pnpm build`           | Builds every package and the site. Run this before packing or publishing.            |
| `pnpm test`            | Runs the Vitest suites in runtime, schema, registry, and CLI. One pass, then exits.  |
| `pnpm test:watch`      | Same suites, kept open and re-running on save.                                       |
| `pnpm typecheck`       | `tsc --noEmit` across every package, including the generated icon sources.           |
| `pnpm lint`            | Checks for byte-order marks, then runs ESLint everywhere.                            |
| `pnpm check-encoding`  | The BOM check on its own. See [Why the BOM check exists](#why-the-bom-check-exists). |
| `pnpm format`          | Prettier, writing in place.                                                          |
| `pnpm format:check`    | Prettier, reporting only — no writes.                                                |
| `pnpm generate`        | Rebuilds the registry from the icon sources. See below.                              |
| `pnpm validate-icons`  | Checks every icon for the mistakes a human review would miss.                        |
| `pnpm create-icon Foo` | Scaffolds a new icon.                                                                |

Turbo caches `build`, `lint`, `typecheck`, and `test`. A second run that changed
nothing finishes in about a second and says `cache hit, replaying logs` — that
is not a bug, it means the inputs are identical.

---

## Working on icons

Three commands, in the order you'll use them.

### 1. Scaffold

```bash
pnpm create-icon Bell
```

Creates `packages/registry/src/icons/Bell/` with four files, already valid and
wired together:

- `paths.ts` — the SVG geometry, and nothing else
- `animation.spec.ts` — how it moves, in the authoring DSL
- `metadata.ts` — name, slug, category, tags, aliases, search terms
- `index.ts` — ties the three together

The name must be PascalCase; the slug is derived from it (`ArrowRight` →
`arrow-right`). Nothing else needs editing — there is no list to add yourself
to, because everything downstream is generated.

### 2. Generate

```bash
pnpm generate
```

Compiles every icon's spec into the intermediate representation and writes
`packages/registry/generated/` — the registry index, one JSON file per icon, the
runtime manifest, and the flattened component sources the CLI copies into user
projects.

**This output is committed**, and CI re-runs `pnpm generate` and fails on any
diff. If you changed an icon and didn't run it, CI will tell you. Run it and
commit the result.

### 3. Validate

```bash
pnpm validate-icons
```

Catches missing metadata, duplicate slugs or IDs, geometry outside the 24-unit
viewBox, animations referring to parts that don't exist, broken imports, and
missing exports. Also runs in CI.

---

## Using the CLI (as a user would)

After `pnpm build`, the CLI is a real binary at `packages/cli/dist/bin.js`:

```bash
node packages/cli/dist/bin.js --help
```

Or point it at a scratch project:

```bash
cd /some/next-app
node /path/to/rehover/packages/cli/dist/bin.js init
node /path/to/rehover/packages/cli/dist/bin.js add bell heart
```

| Command    | What it does                                                                   |
| ---------- | ------------------------------------------------------------------------------ |
| `init`     | Detects the project layout, vendors the runtime, writes `rehover.json`.        |
| `add`      | Copies one or more icons in. Resolves every slug before writing anything.      |
| `list`     | Lists available icons, optionally by category.                                 |
| `search`   | Searches names, tags, aliases, and search terms.                               |
| `validate` | Checks the installed icons in a project still match the registry.              |
| `update`   | Replaces icons and the runtime with newer versions. Skips anything you edited. |
| `doctor`   | Reports the state of a project. Only exits non-zero on genuine breakage.       |

`update` and `doctor` know which files you have edited because every emitted
file carries a provenance header with a hash of its own contents. An edited file
is never silently overwritten. You can override that (`add --overwrite`,
`update --force`), but you have to type it.

Add `--registry <path-or-url>` to any of them to work against a checked-out
mirror instead of the copy bundled into the CLI.

The `examples/next-app` directory was built by running exactly these commands,
so it is the reference for what a real installation looks like.

---

## Tests

```bash
pnpm test                                    # everything, once
pnpm test:watch                              # everything, watching
pnpm --filter @rehover/runtime run test      # one package
pnpm --filter @rehover/icons run test:watch  # the CLI, watching
```

### End-to-end

```bash
pnpm --filter @rehover/website exec playwright install chromium   # once
pnpm --filter @rehover/website run test:e2e
pnpm --filter @rehover/website run test:e2e:ui                    # interactive
```

Playwright builds and serves the site itself, so you do not need `pnpm dev`
running. The first run takes a while because of that build.

---

## Releasing

```bash
pnpm changeset          # describe the change, pick the packages
pnpm changeset status   # what would be released right now
```

Three packages publish: `@rehover/icons`, `@rehover/runtime`, and
`@rehover/schema`. The website, registry, and example app are private and
ignored. Versioning is independent — a runtime patch does not bump the CLI.

Publishing itself is CI's job. Merging a changeset to `master` opens a version
PR; merging that PR publishes with npm provenance.

---

## Before you push

CI runs this, in this order. Running it locally takes about a minute:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm generate && git diff --exit-code -- packages/registry/generated
pnpm validate-icons
```

The `git diff` line is the one people trip on. It fails when the committed
registry no longer matches the icon sources it claims to describe.

---

## Troubleshooting

### "Another next dev server is already running"

```
@rehover/example-next-app#dev: ERROR command … exited (1)

⨯ Another next dev server is already running.
- PID:  31812
- Dir:  D:\...\examples\next-app
```

Next 16 refuses to start a second dev server for a directory that already has
one. The blocker is almost always an orphan: killing `pnpm dev` does not always
take its children with it, so the two `next dev` servers and the tsup watchers
outlive the Turbo process that started them. Nothing in the terminal suggests
they are still there.

Turbo reports this as a failure of whichever app lost the race, which points at
the app rather than at the leftover process — so it reads like a broken example
app, not a stale server.

Clear them all out:

```powershell
# PowerShell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -like '*rehover\icons*' } |
  Stop-Process -Force
```

```bash
# macOS / Linux
pkill -f 'rehover/icons.*(next|tsup|turbo)'
```

Next also names the specific PID, so `taskkill /PID <pid> /F` works if you would
rather not sweep.

### Both apps want port 3000

Expected — the website and the example app are separate Next apps. Whichever
starts second takes 3001. Read the URL out of the log rather than assuming.

If a _stale_ process holds 3000, that is the orphan case above rather than a
port-allocation problem, and killing it fixes both symptoms at once.

---

## Notes on two things that look odd

### Why the BOM check exists

`pnpm lint` starts by scanning for UTF-8 byte-order marks. That is not
theoretical hygiene: PowerShell's `Set-Content -Encoding utf8` writes a BOM, and
it broke this repository three times. A BOM in a `package.json` makes
`JSON.parse` throw, and most call sites read that as "the file isn't there" — so
the failure surfaces as a missing dependency, or an alias that won't resolve,
rather than anything pointing at encoding.

If it fires, rewrite the file without the BOM. In PowerShell, use
`[System.IO.File]::WriteAllText` or `Out-File -Encoding utf8NoBOM`.

### Why watch mode doesn't clean

The tsup configs use `clean: !options.watch`. Turbo starts every `dev` task in
parallel, and the CLI bundles the runtime and schema by resolving them to
`dist/index.js`. If a watcher deletes that directory on each rebuild, anything
resolving it at that moment fails — which is exactly what `pnpm dev` used to do.
`build` still cleans, so stale output never reaches a release.
