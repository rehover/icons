"use client";

import {
  type AnimationIr,
  ICON_DEFAULT_STROKE_WIDTH,
  ICON_VIEWBOX_SIZE,
  type PathsIr,
  REST_STATE,
  type Trigger,
} from "../types/index.js";
// `motion` rather than `m` + LazyMotion on purpose: the lazy variant needs a
// provider mounted somewhere up the tree, and an icon that silently fails to
// animate because the user forgot a provider is a far worse outcome than a few
// KB of features. Icons must work the moment they are pasted in.
import { type SVGMotionProps, motion, useReducedMotion } from "motion/react";
import { type Ref, useId, useMemo, useRef } from "react";
import { applyReducedMotion, toMotionVariants, toTransformStyle } from "./to-motion.js";
import { useIconState } from "./use-icon-state.js";

/**
 * The icon factory.
 *
 * Every Rehover icon is one call to this function. There is no per-icon
 * component logic anywhere in the project, which means every accessibility
 * guarantee, every reduced-motion behaviour, and every performance property is
 * implemented once and inherited by all of them. Fixing a bug here fixes it in
 * five hundred icons at once; the alternative â€” generating a bespoke component
 * per icon â€” would mean five hundred places for the same bug to hide.
 */

/**
 * Props accepted by every icon.
 *
 * Extends Motion's SVG props rather than React's because the root element
 * genuinely is a `motion.svg` â€” Motion redefines `onAnimationStart` and friends
 * with its own semantics, and claiming otherwise would be a lie the type system
 * eventually catches. It also means callers can pass MotionValues in `style` to
 * drive an icon from their own animation.
 *
 * `initial`, `animate`, and `variants` are withheld: those are how the runtime
 * drives the icon, and letting them through would silently disable it.
 *
 * The drag and animation-event handlers are withheld for a duller reason:
 * Motion redefines them over React's DOM equivalents, and the resulting
 * intersection is not assignable to itself under `exactOptionalPropertyTypes`.
 * None of them are meaningful on an icon, so dropping them costs nothing and
 * keeps the strict flag on for the code that benefits from it.
 */
export interface IconProps
  extends Omit<
    SVGMotionProps<SVGSVGElement>,
    | "children"
    | "initial"
    | "animate"
    | "variants"
    | "onAnimationStart"
    | "onDrag"
    | "onDragStart"
    | "onDragEnd"
    | "onDragEnter"
    | "onDragExit"
    | "onDragLeave"
    | "onDragOver"
  > {
  /** Rendered width and height. Defaults to 24. */
  size?: number | string;
  /**
   * Stroke width in canvas units. Defaults to 2.
   *
   * Not scaled with `size`: icons are drawn on a fixed 24-unit canvas, so a
   * larger icon keeps the same stroke ratio, matching how every other modern
   * icon set behaves.
   */
  strokeWidth?: number;
  /** Override the animation's default driver. */
  trigger?: Trigger;
  /**
   * The state to render. Only consulted when the effective trigger is
   * `controlled`, where it is the sole input.
   */
  state?: string;
  /**
   * Accessible name.
   *
   * Providing one makes the icon a labelled image. Omitting one marks it
   * decorative and hides it from assistive technology â€” the correct default,
   * since most icons sit next to text that already says what they mean.
   */
  label?: string;
  ref?: Ref<SVGSVGElement>;
}

export interface CreateIconOptions {
  /** The icon's drawable anatomy. */
  paths: PathsIr;
  /** Its compiled animation. */
  animation: AnimationIr;
  /** Component name, used for React DevTools. */
  displayName: string;
}

export function createIcon({ paths, animation, displayName }: CreateIconOptions) {
  // Parts are sorted once at module scope rather than on every render. With a
  // few hundred icons on a browse page this is the difference between free and
  // measurable.
  const orderedParts = Object.entries(paths).sort(
    ([, a], [, b]) => a.order - b.order,
  );

  /** First non-rest state; what a trigger engages. */
  const activeState = animation.states.find((s) => s !== REST_STATE) ?? REST_STATE;

  function Icon({
    size = ICON_VIEWBOX_SIZE,
    strokeWidth = ICON_DEFAULT_STROKE_WIDTH,
    trigger,
    state: controlledState,
    label,
    ref,
    ...rest
  }: IconProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const prefersReducedMotion = useReducedMotion() ?? false;
    const titleId = useId();

    const effectiveTrigger = trigger ?? animation.trigger;

    const { state, handlers } = useIconState({
      trigger: effectiveTrigger,
      initialState: animation.initialState,
      activeState,
      controlledState,
      reducedMotion: animation.reducedMotion,
      prefersReducedMotion,
      ref: svgRef,
    });

    // Recomputed only when the reduced-motion preference actually flips.
    const resolved = useMemo(
      () =>
        prefersReducedMotion
          ? applyReducedMotion(animation, animation.reducedMotion)
          : animation,
      [prefersReducedMotion],
    );

    const variantsByPart = useMemo(
      () =>
        Object.fromEntries(
          Object.entries(resolved.parts).map(([id, part]) => [
            id,
            { variants: toMotionVariants(part), style: toTransformStyle(part) },
          ]),
        ),
      [resolved],
    );

    const isDecorative = label === undefined;

    return (
      <motion.svg
        ref={mergeRefs(svgRef, ref)}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox={`0 0 ${ICON_VIEWBOX_SIZE} ${ICON_VIEWBOX_SIZE}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={animation.initialState}
        animate={state}
        // Decorative icons are removed from the accessibility tree entirely.
        // `focusable="false"` is specifically for IE/legacy Edge behaviour that
        // still surfaces in some embedded webviews.
        {...(isDecorative
          ? { "aria-hidden": true, focusable: false }
          : { role: "img", "aria-labelledby": titleId })}
        {...handlers}
        {...rest}
      >
        {!isDecorative && <title id={titleId}>{label}</title>}

        {orderedParts.map(([id, part]) => {
          const motionProps = variantsByPart[id];

          return (
            <motion.path
              key={id}
              d={part.shape.d}
              {...(part.filled
                ? { fill: "currentColor", stroke: "none" }
                : { fill: "none" })}
              {...(motionProps === undefined
                ? {}
                : { variants: motionProps.variants, style: motionProps.style })}
            />
          );
        })}
      </motion.svg>
    );
  }

  Icon.displayName = displayName;

  return Icon;
}

/**
 * Combine the internal ref with a caller-provided one.
 *
 * The runtime needs its own handle for the `inView` trigger, but callers must
 * still be able to reach the element. React 19 allows `ref` as a plain prop,
 * so this is a small merge rather than a `forwardRef` dance.
 */
function mergeRefs(
  internal: Ref<SVGSVGElement>,
  external: Ref<SVGSVGElement> | undefined,
): (node: SVGSVGElement | null) => void {
  return (node) => {
    for (const ref of [internal, external]) {
      if (ref === undefined || ref === null) continue;
      if (typeof ref === "function") ref(node);
      else (ref as { current: SVGSVGElement | null }).current = node;
    }
  };
}
