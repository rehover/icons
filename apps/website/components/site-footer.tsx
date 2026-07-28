import Link from "next/link";

const COLUMNS = [
  {
    heading: "Icons",
    links: [
      { href: "/icons", label: "Browse all" },
      { href: "/icons/bell", label: "Bell" },
      { href: "/icons/heart", label: "Heart" },
      { href: "/icons/folder", label: "Folder" },
    ],
  },
  {
    heading: "Documentation",
    links: [
      { href: "/docs", label: "Getting started" },
      { href: "/docs/cli", label: "CLI reference" },
      { href: "/docs/animation", label: "Animation DSL" },
      { href: "/docs/accessibility", label: "Accessibility" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-line/70">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="text-sm font-semibold tracking-tight">Rehover</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
            Animated icons for React. You copy the source, so you own the result.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.heading}>
            <p className="text-xs font-medium tracking-wide text-faint uppercase">
              {column.heading}
            </p>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-line/70 px-6 py-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
        <p>MIT licensed. Built with Motion for React.</p>
        <p>Every icon is yours to change.</p>
      </div>
    </footer>
  );
}
