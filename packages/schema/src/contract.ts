import type {
  AnimationIr,
  Ease,
  Origin,
  PartIr,
  PartShape,
  PartStateIr,
  PathsIr,
  ReducedMotionStrategy,
  Shape,
  TransitionIr,
  Trigger,
} from "@rehover/runtime/types";
import type { z } from "zod";
import {
  type animationIrSchema,
  type partIrSchema,
  type partStateIrSchema,
  type transitionIrSchema,
} from "./animation.js";
import type { partShapeSchema, pathsIrSchema, shapeSchema } from "./paths.js";
import type {
  easeSchema,
  originSchema,
  reducedMotionSchema,
  triggerSchema,
} from "./primitives.js";

/**
 * Compile-time proof that the schemas and the runtime types agree.
 *
 * The runtime defines the shapes and this package validates them, which leaves
 * an obvious failure mode: someone edits one side and not the other, and the
 * generator starts happily publishing IR the renderer cannot read. Nothing at
 * runtime would catch that — the schema would pass, because the schema is what
 * changed.
 *
 * These assertions close that gap. They cost nothing at runtime (the whole file
 * erases) and they fail the build the moment the two definitions diverge.
 *
 * The direction checked is *schema output is assignable to runtime type*, which
 * is the guarantee that actually matters: anything that survives validation is
 * something the renderer can render. Checking the reverse would mostly fight
 * Zod's record-inference quirks without proving anything additional.
 */

/** Fails to compile unless `T` is exactly `true`. */
type Expect<T extends true> = T;

/** True when a value of type `A` can be used wherever `B` is expected. */
type Assignable<A, B> = [A] extends [B] ? true : false;

type _Trigger = Expect<Assignable<z.infer<typeof triggerSchema>, Trigger>>;

type _ReducedMotion = Expect<
  Assignable<z.infer<typeof reducedMotionSchema>, ReducedMotionStrategy>
>;

type _Ease = Expect<Assignable<z.infer<typeof easeSchema>, Ease>>;

type _Origin = Expect<Assignable<z.infer<typeof originSchema>, Origin>>;

type _Shape = Expect<Assignable<z.infer<typeof shapeSchema>, Shape>>;

type _PartShape = Expect<Assignable<z.infer<typeof partShapeSchema>, PartShape>>;

type _PathsIr = Expect<Assignable<z.infer<typeof pathsIrSchema>, PathsIr>>;

type _TransitionIr = Expect<Assignable<z.infer<typeof transitionIrSchema>, TransitionIr>>;

type _PartStateIr = Expect<Assignable<z.infer<typeof partStateIrSchema>, PartStateIr>>;

type _PartIr = Expect<Assignable<z.infer<typeof partIrSchema>, PartIr>>;

type _AnimationIr = Expect<Assignable<z.infer<typeof animationIrSchema>, AnimationIr>>;
