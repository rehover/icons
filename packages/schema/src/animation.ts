import { z } from "zod";
import {
  ACTIVE_STATE,
  REST_STATE,
  animatablePropSchema,
  easeSchema,
  keyframeValueSchema,
  originSchema,
  partIdSchema,
  reducedMotionSchema,
  stateNameSchema,
  triggerSchema,
} from "./primitives.js";

/**
 * The animation intermediate representation.
 *
 * This is the contract between the authoring DSL and every consumer: the Motion
 * renderer, the docs website, the validator, and any future CSS or Lottie
 * backend. It is plain JSON with no ordering ambiguity — every part animates in
 * parallel, and anything that needs to happen "after" something else says so
 * with an explicit `delay`.
 *
 * The `sequence()` and `stagger()` authoring helpers exist precisely so authors
 * can think in terms of ordering while the IR stays free of it.
 */

/** The IR schema version. Bump only for genuinely breaking shape changes. */
export const ANIMATION_IR_VERSION = 1;

/**
 * How a part gets from its current values to its target values.
 *
 * Durations and delays are milliseconds throughout the IR. Motion's API takes
 * seconds; the renderer converts at the boundary. Milliseconds are used here
 * because icon timings are naturally expressed in tens-of-ms and float seconds
 * make specs read badly (`0.08` vs `80`).
 */
export const transitionIrSchema = z
  .object({
    /** Milliseconds. Ignored when `ease.type === "spring"`. */
    duration: z.number().min(0).max(10_000),
    /** Milliseconds to wait before starting. This is how ordering is expressed. */
    delay: z.number().min(0).max(10_000),
    ease: easeSchema,
    /** 0 plays once. -1 repeats forever. */
    repeat: z.number().int().min(-1).max(100),
    repeatType: z.enum(["loop", "reverse", "mirror"]),
    /**
     * Normalised waypoint offsets for multi-keyframe values, ascending from 0
     * to 1. When present its length must match the keyframe array length; that
     * cross-check happens in `partStateIrSchema` where both are visible.
     */
    times: z.array(z.number().min(0).max(1)).min(2).max(16).optional(),
  })
  .refine(
    (t) => t.times === undefined || t.times.every((v, i, a) => i === 0 || v >= a[i - 1]!),
    { message: "`times` must be ascending", path: ["times"] },
  );

export type TransitionIr = z.infer<typeof transitionIrSchema>;

/** What one part does in one state. */
export const partStateIrSchema = z
  .object({
    keyframes: z.record(animatablePropSchema, keyframeValueSchema),
    transition: transitionIrSchema,
  })
  .refine(
    (s) => {
      const { times } = s.transition;
      if (times === undefined) return true;
      // Every multi-waypoint value must have exactly as many waypoints as
      // `times` has offsets, or Motion silently drops the tail.
      return Object.values(s.keyframes).every(
        (v) => !Array.isArray(v) || v.length === times.length,
      );
    },
    {
      message:
        "`times` length must match the length of every keyframe array in this state",
      path: ["transition", "times"],
    },
  );

export type PartStateIr = z.infer<typeof partStateIrSchema>;

/** Everything the renderer needs to know about one part's motion. */
export const partIrSchema = z.object({
  /** Pivot for this part's transforms, in its own bounding-box space. */
  origin: originSchema,
  /** State name -> what this part does there. A part may omit states it ignores. */
  states: z.record(stateNameSchema, partStateIrSchema),
});

export type PartIr = z.infer<typeof partIrSchema>;

/** A fully compiled, renderer-ready icon animation. */
export const animationIrSchema = z
  .object({
    version: z.literal(ANIMATION_IR_VERSION),
    /** Default driver. Overridable per-usage via the `trigger` prop. */
    trigger: triggerSchema,
    /** The state the icon renders in before anything happens. */
    initialState: stateNameSchema,
    reducedMotion: reducedMotionSchema,
    /** Declared states, in author order. Drives the docs UI's state switcher. */
    states: z.array(stateNameSchema).min(1),
    parts: z.record(partIdSchema, partIrSchema),
  })
  .superRefine((ir, ctx) => {
    const declared = new Set(ir.states);

    if (!declared.has(REST_STATE)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Every icon must declare a "${REST_STATE}" state`,
        path: ["states"],
      });
    }

    if (!declared.has(ir.initialState)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `initialState "${ir.initialState}" is not among the declared states`,
        path: ["initialState"],
      });
    }

    if (ir.states.length !== declared.size) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Duplicate state names",
        path: ["states"],
      });
    }

    // A part animating into an undeclared state is dead code that would never
    // run. At three icons this is obvious; at five hundred it is invisible.
    for (const [partId, part] of Object.entries(ir.parts)) {
      for (const stateName of Object.keys(part.states)) {
        if (!declared.has(stateName)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Part "${partId}" defines state "${stateName}" which is not declared`,
            path: ["parts", partId, "states", stateName],
          });
        }
      }
    }

    // An icon whose parts never move in any non-rest state is almost certainly
    // an authoring mistake — usually a spec that compiled to nothing.
    const movesSomewhere = Object.values(ir.parts).some((part) =>
      Object.entries(part.states).some(
        ([name, state]) => name !== REST_STATE && Object.keys(state.keyframes).length > 0,
      ),
    );
    if (!movesSomewhere) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `No part animates outside "${REST_STATE}" — this icon has no motion`,
        path: ["parts"],
      });
    }
  });

export type AnimationIr = z.infer<typeof animationIrSchema>;

/** Narrowing parse that throws with a readable path on failure. */
export function parseAnimationIr(value: unknown): AnimationIr {
  return animationIrSchema.parse(value);
}

/** The conventional two-state shape most icons use. */
export const DEFAULT_STATES = [REST_STATE, ACTIVE_STATE] as const;
