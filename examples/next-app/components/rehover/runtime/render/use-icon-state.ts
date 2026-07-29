// @rehover runtime/render/use-icon-state.ts v0.1.0 165146c63d6502e6cb4d92ffbb9de9bd4c38b6cdd97ad32ee1d803088df20dd2
"use client";

import type { ReducedMotionStrategy, Trigger } from "../types/index";
import {
  type FocusEventHandler,
  type PointerEventHandler,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

/**
 * Exactly the handlers a trigger can attach.
 *
 * Deliberately narrower than React's `DOMAttributes`: that type carries the
 * entire DOM event surface, several members of which Motion redefines on its
 * own elements. Spreading it onto a `motion.svg` drags those conflicts in for
 * no benefit, since a trigger only ever needs pointer and focus events.
 */
export interface IconEventHandlers {
  onPointerEnter?: PointerEventHandler<SVGSVGElement>;
  onPointerLeave?: PointerEventHandler<SVGSVGElement>;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
  onFocus?: FocusEventHandler<SVGSVGElement>;
  onBlur?: FocusEventHandler<SVGSVGElement>;
}

/**
 * The state machine that turns user interaction into a state name.
 *
 * Deliberately the only stateful piece of the runtime. Because triggers are
 * decoupled from the animation itself, this hook is the entire difference
 * between an icon that plays on hover and one that plays on scroll â€” the
 * compiled motion is identical.
 */

export interface UseIconStateOptions {
  readonly trigger: Trigger;
  /** State the icon rests in. */
  readonly initialState: string;
  /** State a trigger engages. Usually `active`. */
  readonly activeState: string;
  /** Driving state for `controlled` triggers. Ignored otherwise. */
  readonly controlledState: string | undefined;
  readonly reducedMotion: ReducedMotionStrategy;
  readonly prefersReducedMotion: boolean;
  /** Element observed by the `inView` trigger. */
  readonly ref: RefObject<SVGSVGElement | null>;
}

export interface IconStateResult {
  readonly state: string;
  readonly handlers: IconEventHandlers;
}

/** Fraction of an icon that must be visible before it counts as in view. */
const IN_VIEW_THRESHOLD = 0.5;

/**
 * Report when an element first scrolls into view.
 *
 * Hand-rolled rather than delegating to Motion's `useInView` for two reasons,
 * both of which bite users rather than us.
 *
 * The first is that Motion's hook constructs an `IntersectionObserver`
 * regardless of whether the icon uses the `inView` trigger. In any environment
 * without that API â€” jsdom, most notably â€” every icon throws on render. A user
 * who adds an icon to a component and watches their whole test suite go red
 * will not enjoy discovering why.
 *
 * The second is that observing at all is wasted work for the overwhelming
 * majority of icons, which are hover-triggered. `enabled` keeps the observer
 * out of the picture entirely for those.
 *
 * When the API is missing the icon is treated as visible, so it animates rather
 * than sitting silently in its rest state forever.
 */
function useInViewOnce(ref: RefObject<Element | null>, enabled: boolean): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!enabled || inView) return;

    const node = ref.current;
    if (node === null) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;

        // Playing once. An icon that replays every time it scrolls past is the
        // most common complaint about scroll-triggered motion.
        setInView(true);
        observer.disconnect();
      },
      { threshold: IN_VIEW_THRESHOLD },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [enabled, inView, ref]);

  return inView;
}

export function useIconState({
  trigger,
  initialState,
  activeState,
  controlledState,
  reducedMotion,
  prefersReducedMotion,
  ref,
}: UseIconStateOptions): IconStateResult {
  const [engaged, setEngaged] = useState(false);

  const inView = useInViewOnce(ref, trigger === "inView");

  const engage = useCallback(() => setEngaged(true), []);
  const disengage = useCallback(() => setEngaged(false), []);

  const state = useMemo(() => {
    if (trigger === "controlled") return controlledState ?? initialState;

    // `none` means the icon never leaves rest, so there is nothing to drive.
    if (prefersReducedMotion && reducedMotion === "none") return initialState;

    if (trigger === "always") return activeState;
    if (trigger === "inView") return inView ? activeState : initialState;

    return engaged ? activeState : initialState;
  }, [
    trigger,
    controlledState,
    initialState,
    activeState,
    prefersReducedMotion,
    reducedMotion,
    inView,
    engaged,
  ]);

  const handlers = useMemo<IconEventHandlers>(() => {
    switch (trigger) {
      case "hover":
        return {
          onPointerEnter: engage,
          onPointerLeave: disengage,
          // Layered on unconditionally: a keyboard user tabbing to a control
          // should see the same affordance a mouse user gets on hover.
          onFocus: engage,
          onBlur: disengage,
        };

      case "tap":
        return {
          onPointerDown: engage,
          onPointerUp: disengage,
          onPointerCancel: disengage,
          // A pointer that leaves mid-press never fires `pointerup` here, which
          // would strand the icon in its active state.
          onPointerLeave: disengage,
          onFocus: engage,
          onBlur: disengage,
        };

      case "focus":
        return { onFocus: engage, onBlur: disengage };

      case "inView":
      case "always":
      case "controlled":
        return {};
    }
  }, [trigger, engage, disengage]);

  return { state, handlers };
}
