import { CopyButton } from "./copy-button";

/**
 * A block of source with a copy affordance.
 *
 * Unhighlighted on purpose. A syntax highlighter is a meaningful dependency and
 * a meaningful amount of client JavaScript, and on a site whose entire point is
 * that motion should feel instant, spending that budget on colouring keywords
 * is the wrong trade. The code is legible, selectable, and copyable — which is
 * what a visitor actually does with it.
 */
export function CodeBlock({
  code,
  filename,
  copyLabel,
  maxHeight,
}: {
  code: string;
  filename?: string;
  copyLabel?: string;
  /** Tailwind max-height class, for long sources that should scroll. */
  maxHeight?: string;
}) {
  return (
    <figure className="overflow-hidden rounded-card border border-line bg-surface">
      <figcaption className="flex items-center gap-3 border-b border-line px-4 py-2">
        <span className="flex-1 truncate font-mono text-xs text-muted">
          {filename ?? "Source"}
        </span>
        <CopyButton value={code} label={copyLabel ?? "Copy source"} />
      </figcaption>

      <div className={`overflow-auto ${maxHeight ?? ""}`}>
        <pre className="p-4 text-[13px] leading-relaxed">
          <code className="font-mono text-ink">{code}</code>
        </pre>
      </div>
    </figure>
  );
}
