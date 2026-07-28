"use client";

import { DynamicIcon, type IconProps } from "@rehover/runtime";
import type { AnimationIr, PathsIr } from "@rehover/schema";

/**
 * Rendering a registry icon.
 *
 * A thin pass-through to the runtime's `DynamicIcon`, which exists precisely
 * for this: the site only knows which icon it is showing at runtime, so it
 * hands data to a stable component rather than building a component type per
 * icon. Creating components during render changes their identity and makes
 * React remount the subtree instead of updating it.
 *
 * Everything crossing the server/client boundary here — `paths` and
 * `animation` — is plain JSON, which is the property the IR was designed for.
 * The same data drives the previews, the source view, and the inspector.
 */
export interface IconRenderProps extends IconProps {
  paths: PathsIr;
  animation: AnimationIr;
}

export function IconRender({ paths, animation, ...props }: IconRenderProps) {
  return <DynamicIcon paths={paths} animation={animation} {...props} />;
}
