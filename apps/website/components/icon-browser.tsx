"use client";

import type { Category, MotionLevel, RegistryIcon } from "@rehover/schema";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { IconCard } from "./icon-card";

/**
 * Search and filtering over the whole set.
 *
 * Filtering happens on the client against data already delivered with the page.
 * At this size a round trip per keystroke would be pure latency for no benefit,
 * and search that lags behind typing is the fastest way to make a library feel
 * small.
 *
 * `useDeferredValue` keeps the input responsive when the grid is large: React
 * renders the new query immediately and the filtered grid at lower priority,
 * rather than blocking each keystroke on re-rendering hundreds of tiles.
 */

const ALL = "all";

/*
 * Filter state is deliberately local rather than mirrored into the URL.
 *
 * Reading `?category=` would mean `useSearchParams`, which pushes this whole
 * component into a client-only boundary — the server would then render a
 * skeleton and the search input would be absent from the HTML entirely. A
 * shareable filter link is not worth the primary interface of the page not
 * existing until JavaScript arrives. If deep links become important, they
 * belong as a route segment, not a query string.
 */
export function IconBrowser({ icons }: { icons: RegistryIcon[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(ALL);
  const [motion, setMotion] = useState<string>(ALL);
  const inputRef = useRef<HTMLInputElement>(null);

  const deferredQuery = useDeferredValue(query);

  const categories = useMemo(() => {
    const seen = new Set<Category>(icons.map((icon) => icon.metadata.category));
    return [...seen].sort();
  }, [icons]);

  const motionLevels = useMemo(() => {
    const seen = new Set<MotionLevel>(icons.map((icon) => icon.metadata.motionLevel));
    return [...seen].sort();
  }, [icons]);

  const results = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();

    return icons.filter((icon) => {
      if (category !== ALL && icon.metadata.category !== category) return false;
      if (motion !== ALL && icon.metadata.motionLevel !== motion) return false;
      if (needle === "") return true;

      // Matched against the generated search terms rather than the name alone,
      // so `trash` finds `Delete` and `like` finds `Heart`.
      return icon.metadata.searchTerms.some((term) => term.includes(needle));
    });
  }, [icons, deferredQuery, category, motion]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("");
            }}
            placeholder="Search icons, tags, or aliases"
            aria-label="Search icons"
            className="w-full rounded-lg border border-line bg-raised py-2.5 pr-3 pl-9 text-sm placeholder:text-faint"
          />
        </div>

        <Filter
          label="Category"
          value={category}
          onChange={setCategory}
          options={categories}
        />
        <Filter
          label="Motion"
          value={motion}
          onChange={setMotion}
          options={motionLevels}
        />
      </div>

      {/*
        Announced politely so a screen reader user learns the result count
        without the grid stealing focus on every keystroke.
      */}
      <p className="mt-4 text-sm text-muted" role="status" aria-live="polite">
        {results.length === icons.length
          ? `${icons.length} icon${icons.length === 1 ? "" : "s"}`
          : `${results.length} of ${icons.length} icons`}
      </p>

      {results.length === 0 ? (
        <div className="mt-10 rounded-card border border-dashed border-line py-20 text-center">
          <p className="font-medium">Nothing matches that</p>
          <p className="mt-1 text-sm text-muted">
            Try a shorter word, or clear the filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory(ALL);
              setMotion(ALL);
              inputRef.current?.focus();
            }}
            className="mt-4 rounded-md border border-line px-3 py-1.5 text-sm transition-colors hover:bg-surface"
          >
            Reset
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {results.map((icon) => (
            <li key={icon.metadata.slug}>
              <IconCard icon={icon} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-line bg-raised px-2.5 py-2 text-sm capitalize"
      >
        <option value={ALL}>All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
