# Changesets

Run `pnpm changeset` when you change something a published package's users would
notice, and commit the generated markdown file alongside your work.

## What is published

| Package | Published | Why |
| --- | --- | --- |
| `@rehover/icons` | yes | The CLI. **The registry ships inside it**, so publishing the CLI is how a new icon reaches anyone. |
| `@rehover/runtime` | yes | For projects that install the runtime rather than vendoring it. |
| `@rehover/schema` | yes | For anyone building tooling against the registry format. |
| `@rehover/registry` | no | Icon sources and the build pipeline. Its output is bundled into the CLI. |
| `@rehover/website` | no | The docs site. |
| `tooling/*` | no | Shared config. |

## Versioning is independent, not locked

Adding an icon is a `@rehover/icons` release and nothing else — the runtime has
not changed, and forcing a version bump on it would tell every consumer to
update for a change that does not affect them.

Because of that, `@rehover/icons` versions move considerably faster than
`@rehover/runtime`. That is expected. The link between the two is the
`runtimeVersion` recorded in each registry document, which is what lets
`rehover doctor` tell a user their vendored runtime is behind the icons they
have installed.

## Choosing a bump

- **patch** — an icon's geometry or timing is corrected; a CLI bug is fixed.
- **minor** — a new icon; a new gesture; a new command or flag.
- **major** — the IR version changes; a runtime export is renamed or removed.

Renaming anything exported from `@rehover/runtime` is always a major. Once the
runtime is vendored into people's repositories, its internal shape is a public
API for anyone who has edited their copy.
