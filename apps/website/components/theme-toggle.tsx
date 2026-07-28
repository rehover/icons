"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY } from "./theme-script";

type Theme = "light" | "dark";

/**
 * Subscribe to the things that can change the theme.
 *
 * Two sources: this toggle writing `data-theme`, and the OS preference
 * changing under a visitor who never chose explicitly.
 */
function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", onChange);

  return () => {
    observer.disconnect();
    query.removeEventListener("change", onChange);
  };
}

function getSnapshot(): Theme {
  const attribute = document.documentElement.getAttribute("data-theme");
  if (attribute === "light" || attribute === "dark") return attribute;

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Light/dark switch.
 *
 * `useSyncExternalStore` rather than an effect that calls `setState`. The theme
 * is genuinely external state — it lives on the `<html>` element, put there by
 * an inline script before React existed — and reading it in an effect would
 * both trip React's cascading-render rule and paint one frame with the wrong
 * label.
 *
 * The server snapshot is `null`, so the button renders inert until the client
 * knows the answer instead of guessing and hydrating into a mismatch.
 */
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getSnapshot, () => null);

  const toggle = useCallback(() => {
    const next: Theme = getSnapshot() === "dark" ? "light" : "dark";

    // Written to the DOM first; the MutationObserver above turns that into the
    // re-render, so there is exactly one source of truth.
    document.documentElement.setAttribute("data-theme", next);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // A blocked localStorage should not break the toggle for this session.
    }
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      // Inert until it knows its own state, rather than announcing a label
      // that might be wrong.
      aria-hidden={theme === null}
      disabled={theme === null}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className="grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8" />
        )}
      </svg>
    </button>
  );
}
