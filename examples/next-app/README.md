# Example: Next.js app

A small app that uses Rehover icons the way a real project does.

**Nothing in `components/rehover/` is hand-written.** It was produced by running
the CLI against this directory:

```bash
npx @rehover/icons init --yes
npx @rehover/icons add bell heart folder
```

That is the point of the example. It exists so the install path is exercised by
a real application build rather than only by tests — if the emitted code stops
compiling in a project that only has `react` and `motion` available, this app
stops building.

## Running it

From the repository root:

```bash
pnpm --filter @rehover/example-next-app dev
```

## Regenerating the icons

If the registry changes, refresh this app the way a user would:

```bash
cd examples/next-app
node ../../packages/cli/dist/bin.js update --runtime
```

Or from scratch:

```bash
rm -rf components/rehover rehover.json
node ../../packages/cli/dist/bin.js init --yes --no-install
node ../../packages/cli/dist/bin.js add bell heart folder --no-install
```

## What it demonstrates

- An icon inside a button, labelled because nothing else names the control.
- A decorative icon beside text that already says what it means.
- Driving an icon from a parent's hover with `trigger="controlled"`, so the
  whole card responds rather than just the 24px glyph.
- Colour and size inherited through `currentColor` and Tailwind utilities.
