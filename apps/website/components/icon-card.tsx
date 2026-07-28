"use client";

import type { RegistryIcon } from "@rehover/schema";
import Link from "next/link";
import { useState } from "react";
import { activeStateOf } from "@/lib/animation";
import { IconRender } from "./icon-render";

/**
 * One tile in the icon grid.
 *
 * Driven in `controlled` mode rather than letting the icon handle its own
 * hover. The pointer is usually over the card's padding, not the 24px glyph, so
 * an icon listening for its own `pointerenter` would sit still while the card
 * visibly highlights — the exact mismatch that makes a grid feel broken.
 *
 * That this is a one-word prop change, with no fork of the runtime and no
 * per-icon special casing, is the payoff for separating triggers from
 * animations back in the IR design.
 */
export function IconCard({ icon }: { icon: RegistryIcon }) {
  const [engaged, setEngaged] = useState(false);
  const active = activeStateOf(icon.animation);

  return (
    <Link
      href={`/icons/${icon.metadata.slug}`}
      onPointerEnter={() => setEngaged(true)}
      onPointerLeave={() => setEngaged(false)}
      onFocus={() => setEngaged(true)}
      onBlur={() => setEngaged(false)}
      className="group flex aspect-square flex-col items-center justify-center gap-3 rounded-card border border-line bg-raised transition-colors hover:border-faint"
    >
      <IconRender
        paths={icon.paths}
        animation={icon.animation}
        trigger="controlled"
        state={engaged ? active : "rest"}
        size={28}
        className="text-ink"
      />
      <span className="text-xs text-muted transition-colors group-hover:text-ink">
        {icon.metadata.slug}
      </span>
    </Link>
  );
}
