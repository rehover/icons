import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import { CommandLine } from "@/components/copy-button";
import { HeroIcons } from "@/components/hero-icons";
import { getAllIcons } from "@/lib/registry";

/**
 * The landing page.
 *
 * One job: make it obvious within a few seconds that these are animated icons,
 * that you copy them rather than install them, and that they are for React.
 * Everything here serves one of those three; anything that served none was cut.
 */

const USAGE_EXAMPLE = `import { Bell } from "@/components/rehover/icons/Bell";

export function Notifications({ count }: { count: number }) {
  return (
    <button className="relative rounded-md p-2">
      <Bell label="Notifications" />
      {count > 0 && <Badge>{count}</Badge>}
    </button>
  );
}`;

const FEATURES = [
  {
    title: "You own the source",
    body: "Icons are copied into your repository, not installed from npm. Change a path, retune a spring, rename the component — nothing here depends on it staying as generated.",
  },
  {
    title: "One runtime, not one per icon",
    body: "Every icon is a single call to the same factory. Accessibility, reduced motion, and SSR behaviour are implemented once and inherited by all of them.",
  },
  {
    title: "Motion described, not hand-coded",
    body: "Animations are written as intent — swing, follow, pulse — and compiled to Motion variants. The compiled form is plain JSON, so tooling can read it without rendering anything.",
  },
  {
    title: "Quiet by default",
    body: "Decorative unless you give it a label, honours prefers-reduced-motion, renders correct SVG on the server, and animates only transform and opacity.",
  },
] as const;

export default async function HomePage() {
  const icons = await getAllIcons();
  const featured = icons.filter((icon) => icon.metadata.featured).slice(0, 6);

  return (
    <>
      <section className="mx-auto max-w-3xl px-6 pt-20 pb-16 text-center sm:pt-28">
        <p className="animate-rise text-sm font-medium text-accent">
          Animated icons for React
        </p>

        <h1
          className="animate-rise mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
          style={{ animationDelay: "60ms" }}
        >
          Icons that move,
          <br />
          and code you keep.
        </h1>

        <p
          className="animate-rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-balance text-muted"
          style={{ animationDelay: "120ms" }}
        >
          Copy an icon into your project and it is yours — source, motion, and all. No
          dependency to keep in step, nothing hidden behind a package boundary.
        </p>

        <div
          className="animate-rise mx-auto mt-10 max-w-md"
          style={{ animationDelay: "180ms" }}
        >
          <CommandLine command="npx @rehover/icons add bell" />
        </div>

        <div
          className="animate-rise mt-6 flex items-center justify-center gap-3"
          style={{ animationDelay: "240ms" }}
        >
          <Link
            href="/icons"
            className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
          >
            Browse icons
          </Link>
          <Link
            href="/docs"
            className="rounded-md border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-surface"
          >
            Read the docs
          </Link>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="px-6 pb-24">
          <HeroIcons icons={featured} />
          <p className="mt-5 text-center text-sm text-faint">
            Hover one. That is the real component, not a recording.
          </p>
        </section>
      )}

      <section className="border-t border-line/70 bg-surface/40">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                It is just a component
              </h2>
              <p className="mt-4 leading-relaxed text-muted">
                No provider to mount, no configuration, no context. The icon lands in
                your components directory as a normal React component and behaves like
                one — including on the server, where it renders correct static SVG before
                any JavaScript arrives.
              </p>
              <p className="mt-4 leading-relaxed text-muted">
                Give it a <code className="font-mono text-sm text-ink">label</code> and it
                becomes a labelled image. Leave it off and it is decorative, hidden from
                screen readers, which is the right default beside text that already says
                what it means.
              </p>
            </div>

            <CodeBlock
              code={USAGE_EXAMPLE}
              filename="components/notifications.tsx"
              copyLabel="Copy usage example"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Built to be maintained
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          The architecture assumes hundreds of icons and many contributors, because that
          is the point at which shortcuts stop being survivable.
        </p>

        <ul className="mt-10 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="bg-canvas p-6">
              <h3 className="font-medium">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line/70">
        <div className="mx-auto max-w-2xl px-6 py-20 text-center">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Start with one icon
          </h2>
          <p className="mt-3 leading-relaxed text-muted">
            Set the project up once, then add icons as you need them.
          </p>

          <div className="mx-auto mt-8 max-w-md space-y-3 text-left">
            <CommandLine command="npx @rehover/icons init" />
            <CommandLine command="npx @rehover/icons add bell heart folder" />
          </div>
        </div>
      </section>
    </>
  );
}
