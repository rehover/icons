import Link from "next/link";

const NAV = [
  {
    heading: "Getting started",
    links: [
      { href: "/docs", label: "Introduction" },
      { href: "/docs/cli", label: "CLI reference" },
    ],
  },
  {
    heading: "Concepts",
    links: [
      { href: "/docs/animation", label: "Animation DSL" },
      { href: "/docs/accessibility", label: "Accessibility" },
    ],
  },
] as const;

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-6xl gap-12 px-6 py-14">
      <nav
        aria-label="Documentation"
        className="sticky top-24 hidden h-fit w-48 shrink-0 lg:block"
      >
        {NAV.map((group) => (
          <div key={group.heading} className="mb-6">
            <p className="text-xs font-medium tracking-wide text-faint uppercase">
              {group.heading}
            </p>
            <ul className="mt-2 space-y-0.5">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block rounded-md px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/*
        `min-w-0` so long code blocks scroll inside their own container instead
        of stretching the flex row and forcing the whole page sideways.
      */}
      <article className="min-w-0 flex-1">{children}</article>
    </div>
  );
}
