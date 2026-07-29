// @rehover runtime/compile.ts v0.1.0 e0a06463f958345daaf740970a38be2db6ead509905c7a5659e332bf39b2ce58
import {
  type AnimatableProp,
  type AnimationIr,
  ANIMATION_IR_VERSION,
  type KeyframeValue,
  type Origin,
  type PartIr,
  type PartStateIr,
  REST_STATE,
  type ReducedMotionStrategy,
  type TransitionIr,
  type Trigger,
  resolveOrigin,
  sameOrigin,
} from "./types/index";
import { isSpring, resolveEase } from "./easing";
import { RehoverCompileError } from "./errors";
import { DEFAULT_DURATIONS, type Gesture, SPRING_NOMINAL_MS } from "./gestures";
import { identityOf, scaleDeviation } from "./identity";
import { round } from "./numbers";
import { defaultEaseFor } from "./timing";

/**
 * The spec -> IR compiler.
 *
 * This is the heart of the system and it is deliberately a pure function over
 * plain data: no React, no DOM, no Motion. That makes it exhaustively testable
 * in a bare Node process, and it is why the website, the validator, and the CLI
 * can all reason about an animation without rendering one.
 */

/** A state's gestures, keyed by part id. */
export type StateGestures<K extends string = string> = Partial<Record<K, Gesture>>;

/** What an author writes in `animation.spec.ts`. */
export interface AnimationSpec<K extends string = string> {
  /** Default driver. Defaults to `hover`. */
  readonly trigger?: Trigger;
  /** Reduced-motion behaviour. Defaults to `static`. */
  readonly reducedMotion?: ReducedMotionStrategy;
  /** State rendered before anything happens. Defaults to `rest`. */
  readonly initialState?: string;
  /**
   * Named states. `rest` is mandatory and is usually empty — the compiler fills
   * it in from whatever the other states touch.
   */
  readonly states: { readonly rest: StateGestures<K> } & Readonly<
    Record<string, StateGestures<K>>
  >;
}

/** How long the return to rest takes when the author does not say. */
const REST_RETURN_MS = 260;

/** Compiled output for one part in one state, plus the pivot it implies. */
interface CompiledGesture {
  readonly keyframes: Partial<Record<AnimatableProp, KeyframeValue>>;
  readonly transition: TransitionIr;
  readonly origin: Origin | null;
}

/** Build a transition, resolving easing and normalising repeat/duration. */
function buildTransition(
  kind: Gesture["kind"],
  options: {
    delay?: number;
    duration?: number;
    ease?: Parameters<typeof resolveEase>[0];
    repeat?: number | "whileActive";
    repeatType?: "loop" | "reverse" | "mirror";
  },
  fallbackEase: Parameters<typeof resolveEase>[0],
): TransitionIr {
  const ease = resolveEase(options.ease ?? fallbackEase);

  // Springs have no true duration. We still record one — the nominal settling
  // time — because `sequence()` needs a number to do its arithmetic with. The
  // renderer ignores it whenever the easing is a spring.
  const duration = isSpring(ease)
    ? SPRING_NOMINAL_MS
    : (options.duration ?? DEFAULT_DURATIONS[kind]);

  return {
    duration,
    delay: options.delay ?? 0,
    ease,
    repeat: options.repeat === "whileActive" ? -1 : (options.repeat ?? 0),
    repeatType: options.repeatType ?? "loop",
  };
}

/**
 * Damped oscillation waypoints.
 *
 * `cycles: 2, angle: 12` yields `[0, 12, -7.2, 4.32, -2.59, 0]`: each half
 * swing retains `decay` of the last one's amplitude, and the motion always
 * starts and ends at rest so it can be replayed cleanly.
 */
function oscillate(angle: number, cycles: number, decay: number): number[] {
  const values: number[] = [0];
  let amplitude = angle;

  for (let i = 0; i < cycles * 2; i += 1) {
    values.push(round(i % 2 === 0 ? amplitude : -amplitude));
    amplitude *= decay;
  }

  values.push(0);
  return values;
}

/**
 * Derive a vertical lift envelope that tracks a scale envelope.
 *
 * A heart that grows should also rise, and it should reach its highest point at
 * the same instant it is largest. Rather than making the author hand-author two
 * parallel arrays and keep them in sync, the lift is computed from the scale's
 * own deviation profile.
 */
function liftEnvelope(scale: KeyframeValue, lift: number): KeyframeValue {
  if (!Array.isArray(scale)) return lift;

  const deviations = scale.map((v) => v - 1);
  const peak = Math.max(...deviations.map(Math.abs));

  if (peak === 0) return scale.map(() => 0);

  return deviations.map((d) => round((d / peak) * lift));
}

/** Compile a single non-`follow` gesture. */
function compileDirectGesture(gesture: Gesture): CompiledGesture {
  switch (gesture.kind) {
    case "swing": {
      const { angle, cycles = 2, decay = 0.6, hold = false, origin } = gesture.options;

      if (cycles < 1 || !Number.isInteger(cycles)) {
        throw new RehoverCompileError("swing `cycles` must be a positive integer");
      }
      if (decay <= 0 || decay > 1) {
        throw new RehoverCompileError("swing `decay` must be in (0, 1]");
      }

      const rotate = hold ? angle : oscillate(angle, cycles, decay);

      return {
        keyframes: { rotate },
        transition: buildTransition("swing", gesture.options, defaultEaseFor(gesture)),
        origin: origin === undefined ? null : resolveOrigin(origin),
      };
    }

    case "pulse": {
      const { scale, lift, origin } = gesture.options;

      return {
        keyframes: {
          scale,
          ...(lift === undefined ? {} : { y: liftEnvelope(scale, lift) }),
        },
        transition: buildTransition("pulse", gesture.options, defaultEaseFor(gesture)),
        origin: origin === undefined ? null : resolveOrigin(origin),
      };
    }

    case "shift": {
      const { x, y } = gesture.options;

      if (x === undefined && y === undefined) {
        throw new RehoverCompileError("shift needs at least one of `x` or `y`");
      }

      return {
        keyframes: {
          ...(x === undefined ? {} : { x }),
          ...(y === undefined ? {} : { y }),
        },
        transition: buildTransition("shift", gesture.options, defaultEaseFor(gesture)),
        origin: null,
      };
    }

    case "draw": {
      const { from = 0, to = 1 } = gesture.options;

      return {
        keyframes: { pathLength: [from, to] },
        transition: buildTransition("draw", gesture.options, defaultEaseFor(gesture)),
        origin: null,
      };
    }

    case "fade": {
      const { from, to } = gesture.options;

      return {
        keyframes: { opacity: from === undefined ? to : [from, to] },
        transition: buildTransition("fade", gesture.options, defaultEaseFor(gesture)),
        origin: null,
      };
    }

    case "keyframes": {
      const { values, options } = gesture;

      if (Object.keys(values).length === 0) {
        throw new RehoverCompileError("keyframes() needs at least one property");
      }

      return {
        keyframes: { ...values },
        transition: buildTransition("keyframes", options, defaultEaseFor(gesture)),
        origin: options.origin === undefined ? null : resolveOrigin(options.origin),
      };
    }

    case "follow":
      // Resolved in a second pass; see `compileState`.
      throw new RehoverCompileError("follow() cannot be compiled directly");
  }
}

/**
 * Apply a `follow`'s gain and lag to an already-compiled source gesture.
 *
 * Only the three options that change the copy are accepted. Easing and duration
 * are inherited deliberately: a follower that eased differently from the thing
 * it follows would not read as following it.
 */
function applyFollow(
  source: CompiledGesture,
  options: { readonly lag: number; readonly gain?: number; readonly delay?: number },
): CompiledGesture {
  const gain = options.gain ?? 1;

  const keyframes: Partial<Record<AnimatableProp, KeyframeValue>> = {};

  for (const [prop, value] of Object.entries(source.keyframes) as [
    AnimatableProp,
    KeyframeValue,
  ][]) {
    keyframes[prop] = Array.isArray(value)
      ? value.map((v) => round(scaleDeviation(prop, v, gain)))
      : round(scaleDeviation(prop, value, gain));
  }

  return {
    keyframes,
    transition: {
      ...source.transition,
      // Lag is relative to when the followed part started, not to zero.
      delay: (options.delay ?? source.transition.delay) + options.lag,
    },
    origin: source.origin,
  };
}

/** Result of compiling one state: part states plus any pivots they declared. */
interface CompiledState {
  readonly parts: Record<string, PartStateIr>;
  readonly origins: Record<string, Origin>;
}

/** Compile every part's gesture for a single state, resolving `follow` last. */
function compileState(stateName: string, gestures: StateGestures): CompiledState {
  const direct = new Map<string, CompiledGesture>();
  const follows = new Map<string, Extract<Gesture, { kind: "follow" }>>();

  for (const [partId, gesture] of Object.entries(gestures)) {
    if (gesture === undefined) continue;

    if (gesture.kind === "follow") {
      follows.set(partId, gesture);
      continue;
    }

    try {
      direct.set(partId, compileDirectGesture(gesture));
    } catch (error) {
      throw new RehoverCompileError(
        error instanceof Error ? error.message : String(error),
        { state: stateName, part: partId },
      );
    }
  }

  // Resolve follows iteratively so a follow may reference another follow.
  // Each pass must resolve at least one, or the remainder form a cycle.
  let remaining = [...follows.entries()];

  while (remaining.length > 0) {
    const stillUnresolved: typeof remaining = [];

    for (const entry of remaining) {
      const [partId, gesture] = entry;
      const source = direct.get(gesture.source);

      if (source === undefined) {
        if (!follows.has(gesture.source)) {
          throw new RehoverCompileError(
            `follow("${gesture.source}") references a part that does not move in this state`,
            { state: stateName, part: partId },
          );
        }
        stillUnresolved.push(entry);
        continue;
      }

      direct.set(partId, applyFollow(source, gesture.options));
    }

    if (stillUnresolved.length === remaining.length) {
      const cycle = stillUnresolved.map(([id]) => id).join(", ");
      throw new RehoverCompileError(`follow() cycle between parts: ${cycle}`, {
        state: stateName,
      });
    }

    remaining = stillUnresolved;
  }

  const parts: Record<string, PartStateIr> = {};
  const origins: Record<string, Origin> = {};

  for (const [partId, compiled] of direct) {
    parts[partId] = { keyframes: compiled.keyframes, transition: compiled.transition };
    if (compiled.origin !== null) origins[partId] = compiled.origin;
  }

  return { parts, origins };
}

/**
 * Compile an authored spec into renderer-ready IR.
 *
 * @param spec The authored animation.
 * @param partIds Every part declared in `paths.ts`. Used to reject animations
 *   targeting parts that do not exist — a belt-and-braces check alongside the
 *   compile-time generic in `defineAnimation`, since the generator and CLI can
 *   reach this function with data TypeScript never saw.
 */
export function compileAnimation(
  spec: AnimationSpec,
  partIds: readonly string[],
): AnimationIr {
  const known = new Set(partIds);
  const stateNames = Object.keys(spec.states);

  const compiled = new Map<string, CompiledState>();

  for (const stateName of stateNames) {
    const gestures = spec.states[stateName] ?? {};

    for (const partId of Object.keys(gestures)) {
      if (!known.has(partId)) {
        throw new RehoverCompileError(
          `animates "${partId}", which is not declared in paths.ts (known parts: ${partIds.join(", ")})`,
          { state: stateName },
        );
      }
    }

    compiled.set(stateName, compileState(stateName, gestures));
  }

  // Every property touched by any non-rest state, per part. These are what
  // `rest` must be able to return to.
  const touched = new Map<string, Set<AnimatableProp>>();

  for (const [stateName, state] of compiled) {
    if (stateName === REST_STATE) continue;

    for (const [partId, partState] of Object.entries(state.parts)) {
      const set = touched.get(partId) ?? new Set<AnimatableProp>();
      for (const prop of Object.keys(partState.keyframes) as AnimatableProp[]) {
        set.add(prop);
      }
      touched.set(partId, set);
    }
  }

  const restState = compiled.get(REST_STATE);
  if (restState === undefined) {
    throw new RehoverCompileError(`spec is missing the required "${REST_STATE}" state`);
  }

  // Synthesise the resting values. An author-declared rest gesture always wins;
  // this only fills the gaps, which is what lets most specs write `rest: {}`.
  for (const [partId, props] of touched) {
    const authored = restState.parts[partId];
    const existing = authored?.keyframes ?? {};

    const filled: Partial<Record<AnimatableProp, KeyframeValue>> = { ...existing };
    for (const prop of props) {
      if (filled[prop] === undefined) filled[prop] = identityOf(prop);
    }

    restState.parts[partId] = {
      keyframes: filled,
      transition:
        authored?.transition ??
        buildTransition("keyframes", { duration: REST_RETURN_MS }, "smooth"),
    };
  }

  // Assemble per-part IR. A part's origin is whatever any state declared for
  // it; conflicting origins across states would mean a part pivoting from two
  // places, which is never intentional.
  const parts: Record<string, PartIr> = {};
  const allPartIds = new Set<string>();

  for (const state of compiled.values()) {
    for (const partId of Object.keys(state.parts)) allPartIds.add(partId);
  }

  for (const partId of allPartIds) {
    let origin: Origin = { space: "bbox", x: 0.5, y: 0.5 };
    let originSetBy: string | null = null;

    for (const [stateName, state] of compiled) {
      const declared = state.origins[partId];
      if (declared === undefined) continue;

      if (originSetBy !== null && !sameOrigin(declared, origin)) {
        throw new RehoverCompileError(
          `declares different origins in "${originSetBy}" and "${stateName}"; a part pivots from one point`,
          { part: partId },
        );
      }

      origin = declared;
      originSetBy = stateName;
    }

    const states: Record<string, PartStateIr> = {};
    for (const [stateName, state] of compiled) {
      const partState = state.parts[partId];
      if (partState !== undefined) states[stateName] = partState;
    }

    parts[partId] = { origin, states };
  }

  const ir: AnimationIr = {
    version: ANIMATION_IR_VERSION,
    trigger: spec.trigger ?? "hover",
    initialState: spec.initialState ?? REST_STATE,
    reducedMotion: spec.reducedMotion ?? "static",
    states: stateNames,
    parts,
  };

  assertCoherent(ir);

  return ir;
}

/**
 * Whole-animation checks that no individual gesture can make.
 *
 * These were originally a Zod `superRefine`, and moving them here was not a
 * downgrade. The runtime is vendored into users' projects, so anything it
 * imports becomes their dependency and ships to their browser — paying for a
 * schema validator to re-derive facts this repository already proves at build
 * time was the wrong trade twice over.
 *
 * They stay in the compiler rather than moving wholesale to the generator
 * because they are cheap loops with precise messages, and a user who edits
 * their own copy of an icon deserves to be told what they broke. The Zod schema
 * still exists in `@rehover/schema` and still runs during `pnpm generate`, as a
 * second, independent check on everything published.
 */
function assertCoherent(ir: AnimationIr): void {
  const declared = new Set(ir.states);

  if (!declared.has(REST_STATE)) {
    throw new RehoverCompileError(`every icon must declare a "${REST_STATE}" state`);
  }

  if (declared.size !== ir.states.length) {
    throw new RehoverCompileError("duplicate state names");
  }

  if (!declared.has(ir.initialState)) {
    throw new RehoverCompileError(
      `initialState "${ir.initialState}" is not among the declared states`,
    );
  }

  for (const [partId, part] of Object.entries(ir.parts)) {
    for (const stateName of Object.keys(part.states)) {
      if (!declared.has(stateName)) {
        throw new RehoverCompileError(`defines undeclared state "${stateName}"`, {
          part: partId,
        });
      }
    }
  }

  // An icon whose parts never move outside rest is almost always a spec that
  // compiled to nothing — invisible in review, and silently inert in an app.
  const movesSomewhere = Object.values(ir.parts).some((part) =>
    Object.entries(part.states).some(
      ([name, state]) => name !== REST_STATE && Object.keys(state.keyframes).length > 0,
    ),
  );

  if (!movesSomewhere) {
    throw new RehoverCompileError(
      `no part animates outside "${REST_STATE}" — this icon has no motion`,
    );
  }
}
