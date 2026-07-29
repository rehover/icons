# @rehover/icons

Copy beautiful animated icons into your React project. You own the source.

```bash
npx @rehover/icons init
npx @rehover/icons add bell heart folder
```

That writes real files into your repository:

```
components/rehover/
  runtime/        the animation engine — yours to edit
  icons/Bell.tsx  one self-contained file per icon
rehover.json
```

Then use it like any other component:

```tsx
import { Bell } from "@/components/rehover/icons/Bell";

<Bell label="Notifications" />;
```

## Why files instead of a package

Because an icon's motion is a design decision, and design decisions belong to
the person making them. If a bell should swing further, you open the file and
change `angle: 11` to `angle: 20`. There is no theming API to learn and no
upstream maintainer to convince.

The only runtime dependency your icons have is [Motion](https://motion.dev),
which the CLI installs for you.

## Commands

| Command | What it does |
| --- | --- |
| `init` | Set the project up. Asks where icons go and whether to copy the runtime in or install it from npm. |
| `add <icons...>` | Copy icons in. Accepts slugs, component names, or aliases. |
| `list` | Every available icon, grouped by category. |
| `search <query>` | Find an icon by name, tag, or alias. |
| `update [icons...]` | Bring installed icons up to what the registry ships. |
| `doctor` | Report the state of the installation. |
| `validate` | Check the setup is coherent. Exits non-zero on problems, for CI. |

Run any command with `--help` for its flags.

## Editing icons is expected

Every file the CLI writes carries a one-line header recording the hash of its
contents as delivered:

```
// @rehover bell v0.1.0 b031f80814fdf8f7…
```

That is how `update` can tell a file nobody has touched from one you have worked
on. Untouched files are replaced; edited ones are reported and left exactly as
they are. `--force` overrides that, but you have to ask for it.

Run `rehover doctor` to see which of your icons are still stock and which have
become yours.

## Offline and reproducible

The icon registry ships **inside** this package rather than being fetched at
install time. `npx` already resolves the latest version, so you get the latest
icons anyway — without a service that has to be up, a network call during
install, or two machines disagreeing about what `add bell` produced.

Teams running a private mirror can point any command at one:

```bash
npx @rehover/icons add bell --registry https://icons.internal.example.com/r
```

## Links

- [Documentation](https://rehover.dev/docs)
- [Browse icons](https://rehover.dev/icons)
- [Animation DSL](https://rehover.dev/docs/animation)

MIT licensed.
