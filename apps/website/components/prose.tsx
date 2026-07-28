/**
 * Documentation typography.
 *
 * Hand-rolled rather than reaching for a typography plugin. The docs use a
 * handful of elements and a plugin would bring opinions about a dozen more,
 * which then have to be overridden one at a time.
 */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="
        max-w-2xl
        [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2
        [&_code]:rounded [&_code]:bg-surface [&_code]:px-1.5 [&_code]:py-0.5
        [&_code]:font-mono [&_code]:text-[0.85em]
        [&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight
        [&_h3]:mt-8 [&_h3]:text-base [&_h3]:font-medium
        [&_li]:leading-relaxed [&_li]:text-muted
        [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5
        [&_p]:mt-4 [&_p]:leading-relaxed [&_p]:text-muted
        [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5
        [&_strong]:font-medium [&_strong]:text-ink
      "
    >
      {children}
    </div>
  );
}

export function DocsHeader({ title, lead }: { title: string; lead: string }) {
  return (
    <header className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted">{lead}</p>
    </header>
  );
}
