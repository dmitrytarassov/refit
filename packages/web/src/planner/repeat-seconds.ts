import { DEFAULT_REPEAT_SECONDS } from "./repeat-defaults";
import { sumMeasures } from "./sum-measures";

import type { RepeatBlock } from "../types/repeat-block";
import type { WorkoutStep } from "../types/workout-step";

export function sumRepeat(
  block: RepeatBlock,
  measure: (step: WorkoutStep) => number,
): number {
  return sumMeasures(block.steps, (step, index) => {
    const skip = block.skipLast && index === block.steps.length - 1;
    return (block.times - Number(skip)) * measure(step);
  });
}

/** Ridden length of a repeat: its cycle `times` over minus a skipped last step; a placeholder for an empty one. */
export function repeatSeconds(block: RepeatBlock): number {
  if (block.steps.length === 0) {
    return DEFAULT_REPEAT_SECONDS;
  }
  return sumRepeat(block, (step) => step.seconds);
}
