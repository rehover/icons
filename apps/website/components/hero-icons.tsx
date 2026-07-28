"use client";

import type { RegistryIcon } from "@rehover/schema";
import Link from "next/link";
import { useState } from "react";
import { activeStateOf } from "@/lib/animation";
import { IconRender } from "./icon-render";

/**
 * The hero's row of live icons.
 *
 * These are the product, so they get to be the illustration. No screenshot, no
 * looping video — the first thing a visitor touches is the real component,
 * rendered from the real registry, running the real runtime.
 *
 * One icon plays on mount so the page is not inert for someone who never moves
 * their pointer, which includes anyone arriving on a phone.
 */
export function HeroIcons({ icons }: { icons: RegistryIcon[] }) {
  const [engaged, setEngaged] = useState<string | null>(null);

  return (
    <ul className="flex flex-wrap items-center justify-center gap-3">
      {icons.map((icon, index) => {
        const slug = icon.metadata.slug;
        const active = activeStateOf(icon.animation);

        return (
          <li key={slug}>
            <Link
              href={`/icons/${slug}`}
              onPointerEnter={() => setEngaged(slug)}
              onPointerLeave={() => setEngaged(null)}
              onFocus={() => setEngaged(slug)}
              onBlur={() => setEngaged(null)}
              aria-label={`${icon.metadata.name}: ${icon.metadata.description}`}
              className="animate-rise grid size-20 place-items-center rounded-card border border-line bg-raised transition-colors hover:border-faint sm:size-24"
              style={{ animationDelay: `${120 + index * 70}ms` }}
            >
              <IconRender
                paths={icon.paths}
                animation={icon.animation}
                // The first icon uses its own `inView` driver so it plays once
                // on arrival; the rest follow the pointer.
                trigger={index === 0 && engaged === null ? "inView" : "controlled"}
                state={engaged === slug ? active : "rest"}
                size={32}
                className="text-ink"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
