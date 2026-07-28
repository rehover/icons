"use client";

import type { RegistryIcon } from "@rehover/schema";
import { useState } from "react";
import { activeStateOf } from "@/lib/animation";
import { IconRender } from "./icon-render";

const SIZES = [24, 32, 48, 64] as const;

/**
 * The large preview on an icon's page.
 *
 * Explicitly replayable. Hover is how an icon behaves in an application, but it
 * is a poor way to *evaluate* one — the motion starts the instant the pointer
 * arrives, which is usually before you are looking at it. A deliberate replay
 * lets someone watch the same 700ms as many times as they need.
 *
 * The size row exists because that is the question people actually have: does
 * this still read at 24px? Stroke width is fixed in canvas units, so scaling is
 * genuinely representative rather than an approximation.
 */
export function IconStage({ icon }: { icon: RegistryIcon }) {
  const active = activeStateOf(icon.animation);

  const [state, setState] = useState("rest");
  const [size, setSize] = useState<number>(64);
  const [nonce, setNonce] = useState(0);

  const replay = () => {
    // Returning to rest and back is what makes a replay actually replay; Motion
    // will not re-run an animation for a state it is already in.
    setState("rest");
    setNonce((value) => value + 1);
    requestAnimationFrame(() => setState(active));
  };

  return (
    <div className="rounded-card border border-line bg-raised">
      <div
        className="grid min-h-64 place-items-center p-10"
        onPointerEnter={() => setState(active)}
        onPointerLeave={() => setState("rest")}
      >
        <IconRender
          key={nonce}
          paths={icon.paths}
          animation={icon.animation}
          trigger="controlled"
          state={state}
          size={size}
          label={`${icon.metadata.name} preview`}
          className="text-ink"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <button
          type="button"
          onClick={replay}
          className="rounded-md border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface"
        >
          Replay
        </button>

        <div
          className="ml-auto flex items-center gap-1"
          role="group"
          aria-label="Preview size"
        >
          {SIZES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSize(option)}
              aria-pressed={size === option}
              className={`rounded-md px-2.5 py-1.5 text-xs tabular-nums transition-colors ${
                size === option
                  ? "bg-surface font-medium text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
