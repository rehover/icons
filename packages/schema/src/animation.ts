import { ANIMATION_IR_VERSION, REST_STATE } from "@rehover/runtime/types";
import { z } from "zod";
import {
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
 * Zod schemas for the animation IR.
 *
 * The compiler in `@rehover/runtime` performs its own structural checks — it
 * has to, since it runs in users' projects where these schemas are deliberately
 * absent. This is the second, independent check: it runs during `pnpm generate`
 * over everything about to be published, and it validates shape details the
 * compiler has no cheap way to re-derive (waypoint counts, bezier ranges,
 * spring positivity).
 *
 * Two checks that agree is the point. If they ever disagree, one of them has a
 * bug, and finding that out at build time is exactly when we want to.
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
    times: z.array(z.number().min(0).max(1)).min(2).max(16).optional(),
  })
  .refine(
    (t) => t.times === undefined || t.times.every((v, i, a) => i === 0 || v >= a[i - 1]!),
    { message: "`times` must be ascending", path: ["times"] },
  );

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

export const partIrSchema = z.object({
  origin: originSchema,
  states: z.record(stateNameSchema, partStateIrSchema),
});

export const animationIrSchema = z
  .object({
    version: z.literal(ANIMATION_IR_VERSION),
    trigger: triggerSchema,
    initialState: stateNameSchema,
    reducedMotion: reducedMotionSchema,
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

/** Narrowing parse that throws with a readable path on failure. */
export function parseAnimationIr(value: unknown): unknown {
  return animationIrSchema.parse(value);
}
