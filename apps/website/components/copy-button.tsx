"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Copy to clipboard, with feedback that does not lie.
 *
 * The confirmation only appears once the write actually resolved. Showing
 * "Copied" optimistically is a small dishonesty that costs the user real time
 * when the clipboard is unavailable — over http, in a sandboxed iframe, or
 * where permission was denied — because they paste nothing and blame
 * themselves.
 */
export function useCopy(text: string) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  const copy = useCallback(async () => {
    if (timer.current !== null) clearTimeout(timer.current);

    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }

    timer.current = setTimeout(() => setState("idle"), 2000);
  }, [text]);

  return { state, copy };
}

interface CopyButtonProps {
  value: string;
  /** What was copied, for the accessible label: "Copy install command". */
  label: string;
  className?: string;
}

export function CopyButton({ value, label, className = "" }: CopyButtonProps) {
  const { state, copy } = useCopy(value);

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={label}
      className={`grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink ${className}`}
    >
      {/*
        The result is announced politely rather than shown only as an icon
        change, which a screen reader user would never learn about.
      */}
      <span className="sr-only" role="status">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : ""}
      </span>

      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {state === "copied" ? (
          <path d="m20 6-11 11-5-5" />
        ) : state === "failed" ? (
          <path d="M18 6 6 18M6 6l12 12" />
        ) : (
          <>
            <rect width="13" height="13" x="9" y="9" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </>
        )}
      </svg>
    </button>
  );
}

/** A terminal-style command with a copy affordance. */
export function CommandLine({ command }: { command: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-2.5">
      <span aria-hidden="true" className="font-mono text-sm text-faint select-none">
        $
      </span>
      <code className="flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap text-ink">
        {command}
      </code>
      <CopyButton value={command} label={`Copy command: ${command}`} />
    </div>
  );
}
