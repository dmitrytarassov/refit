import { repeatSeconds, sumRepeat } from "./repeat-seconds";
import { sumMeasures } from "./sum-measures";

import type { WorkoutBlock } from "../types/repeat-block";
import type { WorkoutStep } from "../types/workout-step";

export function workoutSeconds(blocks: WorkoutBlock[]): number {
  return blocks.reduce(
    (sum, block) =>
      sum + (block.kind === "repeat" ? repeatSeconds(block) : block.seconds),
    0,
  );
}

export function workoutTss(blocks: WorkoutBlock[]): number {
  const load = (step: WorkoutStep): number => {
    if (step.kind === "free") {
      return 0;
    }
    const { from: a, to: b, seconds } = step;
    return step.kind === "ramp"
      ? (seconds * (a * a + a * b + b * b)) / 3
      : seconds * a * a;
  };
  const total = sumMeasures(blocks, (block) =>
    block.kind === "repeat" ? sumRepeat(block, load) : load(block),
  );
  // Remove floating-point noise at half points before the UI rounds the total.
  return Number((total / 36).toPrecision(15));
}
