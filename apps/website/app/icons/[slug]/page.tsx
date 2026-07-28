import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnimationInspector } from "@/components/animation-inspector";
import { CodeBlock } from "@/components/code-block";
import { CommandLine } from "@/components/copy-button";
import { IconStage } from "@/components/icon-stage";
import { getIcon, getIconSlugs } from "@/lib/registry";

/**
 * An icon's documentation page.
 *
 * Everything a person needs before committing an icon to their codebase, in the
 * order they need it: what it looks like moving, how to get it, what the source
 * says, how to change it, and how it behaves for people who cannot see it.
 *
 * Statically generated per icon. There is no request-time data here, so there
 * is no reason for any of it to be computed more than once.
 */

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const slugs = await getIconSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const icon = await getIcon(slug);

  if (icon === null) return { title: "Icon not found" };

  return {
    title: icon.metadata.name,
    description: icon.metadata.description,
    // Aliases are what people actually search for; putting them in keywords is
    // the one place that still does anything useful.
    keywords: [...icon.metadata.tags, ...icon.metadata.aliases],
    openGraph: {
      title: `${icon.metadata.name} — Rehover`,
      description: icon.metadata.description,
    },
  };
}

export default async function IconPage({ params }: Params) {
  const { slug } = await params;
  const icon = await getIcon(slug);

  if (icon === null) notFound();

  const { metadata, files, animation, dependencies } = icon;
  const source = files.find((file) => file.target === "icons");

  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      <nav className="text-sm" aria-label="Breadcrumb">
        <Link href="/icons" className="text-muted transition-colors hover:text-ink">
          Icons
        </Link>
        <span className="mx-2 text-faint" aria-hidden="true">
          /
        </span>
        <span>{metadata.name}</span>
      </nav>

      <header className="mt-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {metadata.name}
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          {metadata.description}.
        </p>

        <ul className="mt-5 flex flex-wrap gap-2">
          <Tag>{metadata.category}</Tag>
          <Tag>{metadata.motionLevel} motion</Tag>
          {metadata.aliases.map((alias) => (
            <Tag key={alias}>also: {alias}</Tag>
          ))}
        </ul>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
        <IconStage icon={icon} />

        <aside className="space-y-6">
          <section>
            <h2 className="text-sm font-medium">Install</h2>
            <div className="mt-3">
              <CommandLine command={`npx @rehover/icons add ${metadata.slug}`} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-faint">
              Writes one file into your project. Run{" "}
              <code className="font-mono">init</code> first if you have not already.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-medium">Import</h2>
            <div className="mt-3 rounded-lg border border-line bg-surface px-3 py-2.5">
              <code className="font-mono text-xs break-all text-ink">
                {`import { ${metadata.name} } from "@/components/rehover/icons/${metadata.name}";`}
              </code>
            </div>
          </section>

          {dependencies.length > 0 && (
            <section>
              <h2 className="text-sm font-medium">Requires</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {dependencies.map((dependency) => (
                  <Tag key={dependency}>{dependency}</Tag>
                ))}
              </ul>
              <p className="mt-2 text-xs text-faint">
                The CLI installs these for you if they are missing.
              </p>
            </section>
          )}
        </aside>
      </div>

      <Section title="Source" description="This is the file you receive. It is yours to edit.">
        {source === undefined ? (
          <p className="text-sm text-muted">No source available for this icon.</p>
        ) : (
          <CodeBlock
            code={source.content}
            filename={`components/rehover/icons/${source.path}`}
            copyLabel={`Copy ${metadata.name} source`}
            maxHeight="max-h-[32rem]"
          />
        )}
      </Section>

      <Section
        title="Animation"
        description="Compiled from the spec in the source above. Every value here is plain JSON."
      >
        <AnimationInspector animation={animation} />
      </Section>

      <Section title="Props" description="Everything an SVG element accepts, plus these.">
        <PropsTable />
      </Section>

      <Section
        title="Customisation"
        description="The icon is a normal component, so most changes are ordinary React."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Note title="Colour">
            The icon paints with <code className="font-mono text-xs">currentColor</code>,
            so it inherits from its parent. Set{" "}
            <code className="font-mono text-xs">className=&quot;text-blue-500&quot;</code>{" "}
            or any colour utility.
          </Note>
          <Note title="Size and weight">
            <code className="font-mono text-xs">size</code> scales the rendered box;{" "}
            <code className="font-mono text-xs">strokeWidth</code> is in canvas units, so
            a larger icon keeps the same visual weight.
          </Note>
          <Note title="Retuning the motion">
            Open the file and change the gesture. Increase{" "}
            <code className="font-mono text-xs">angle</code>, add{" "}
            <code className="font-mono text-xs">cycles</code>, swap the easing —{" "}
            <code className="font-mono text-xs">rehover validate</code> will notice the
            file is yours and leave it alone from then on.
          </Note>
          <Note title="Driving it yourself">
            Pass <code className="font-mono text-xs">trigger=&quot;controlled&quot;</code>{" "}
            and a <code className="font-mono text-xs">state</code> prop to animate from
            your own logic — a parent&apos;s hover, a form result, a timer.
          </Note>
        </div>
      </Section>

      <Section
        title="Accessibility"
        description="Sensible by default, with one decision left to you."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Note title="Decorative by default">
            Without a <code className="font-mono text-xs">label</code>, the icon is
            <code className="font-mono text-xs"> aria-hidden</code>. That is correct
            beside text that already says what it means.
          </Note>
          <Note title="Labelled when it carries meaning">
            Pass <code className="font-mono text-xs">label</code> and it becomes a
            labelled image with a <code className="font-mono text-xs">&lt;title&gt;</code>
            — for icon-only buttons where nothing else names the action.
          </Note>
          <Note title="Reduced motion">
            This icon is set to{" "}
            <code className="font-mono text-xs">{animation.reducedMotion}</code>. Visitors
            who ask for reduced motion get that behaviour automatically.
          </Note>
          <Note title="Keyboard">
            Focus triggers the same animation as hover, so an icon inside a focusable
            control responds to keyboard navigation without extra wiring.
          </Note>
        </div>
      </Section>
    </div>
  );
}

const PROPS = [
  ["size", "number | string", "24", "Rendered width and height."],
  ["strokeWidth", "number", "2", "Stroke weight in canvas units."],
  ["label", "string", "—", "Accessible name. Omit to keep the icon decorative."],
  ["trigger", "Trigger", "the icon's own", "hover, tap, focus, inView, always, controlled."],
  ["state", "string", "—", "The state to render. Only used when trigger is controlled."],
] as const;

function PropsTable() {
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full min-w-2xl text-left text-sm">
        <thead className="border-b border-line bg-surface/60">
          <tr>
            {["Prop", "Type", "Default", "Description"].map((heading) => (
              <th
                key={heading}
                scope="col"
                className="px-4 py-2.5 text-xs font-medium tracking-wide text-faint uppercase"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PROPS.map(([name, type, fallback, description]) => (
            <tr key={name} className="border-b border-line/60 last:border-0">
              <td className="px-4 py-2.5 font-mono text-xs">{name}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-muted">{type}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-muted">{fallback}</td>
              <td className="px-4 py-2.5 text-muted">{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-16">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-1.5 text-sm text-muted">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line p-4">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <li className="rounded-full border border-line px-2.5 py-1 text-xs text-muted capitalize">
      {children}
    </li>
  );
}
