"use client";

import { useState } from "react";
import { Folder } from "@/components/rehover/icons/Folder";

/**
 * Driving an icon from its container.
 *
 * The pointer spends most of its time over the card's padding rather than the
 * 24px glyph, so an icon listening for its own `pointerenter` would sit still
 * while the card visibly highlighted. `trigger="controlled"` hands the decision
 * to whoever actually knows when the interaction started.
 */
export function FolderCard() {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="flex w-full items-center gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
    >
      <Folder trigger="controlled" state={hovered ? "active" : "rest"} />
      <span>
        <span className="block text-sm font-medium">Project files</span>
        <span className="block text-sm opacity-60">12 items</span>
      </span>
    </button>
  );
}
