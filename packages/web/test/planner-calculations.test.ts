import { describe, expect, test } from "bun:test";

import { editDuration, editPowerTarget } from "../src/planner/edit-step-values";
import { axisSeconds, axisTickStep } from "../src/planner/planner-axis";
import { workoutSeconds, workoutTss } from "../src/planner/workout-totals";
import type { WorkoutBlock } from "../src/types/repeat-block";

describe("workout calculations", () => {
  test("preserves the original target when the displayed value stays unchanged", () => {
    expect(editPowerTarget(146 / 220, 100, 66)).toBe(146 / 220);
    expect(editPowerTarget(0.56, 223, 125)).toBe(0.56);
    expect(editPowerTarget(0.56, 223, 126)).toBe(126 / 223);
    expect(editPowerTarget(0.56, 100, 57)).toBe(0.57);
  });

  test("keeps the previous value for invalid edits", () => {
    for (const value of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      -1,
      0.25,
      1e20,
    ]) {
      expect(editDuration(300, "min", value)).toBe(300);
      expect(editPowerTarget(0.56, 200, value)).toBe(0.56);
    }
    expect(editPowerTarget(0.56, 0, 100)).toBe(0.56);
    expect(editDuration(300, "min", 0)).toBe(300);
    expect(editDuration(300, "sec", 60)).toBe(300);
    expect(editDuration(300, "sec", 15)).toBe(315);
    expect(editDuration(315, "min", 1)).toBe(75);
  });

  test("rounds a half point up after repeated steady steps", () => {
    const blocks: WorkoutBlock[] = [
      {
        kind: "repeat",
        times: 5,
        skipLast: false,
        steps: [{ kind: "steady", seconds: 250, from: 0.84, to: 0.84 }],
      },
    ];
    expect(workoutSeconds(blocks)).toBe(1250);
    expect(Math.round(workoutTss(blocks))).toBe(25);
  });

  test("gives separate steps and a repeat the same half point", () => {
    const step = { kind: "steady" as const, seconds: 285, from: 0.6, to: 0.6 };
    const blocks: WorkoutBlock[] = Array.from({ length: 30 }, () => step);
    expect(workoutTss(blocks)).toBe(85.5);
    expect(
      workoutTss([
        { kind: "repeat", times: 30, skipLast: false, steps: [step] },
      ]),
    ).toBe(85.5);
  });

  test("integrates linear ramps and omits the final recovery", () => {
    const blocks: WorkoutBlock[] = [
      {
        kind: "repeat",
        times: 3,
        skipLast: true,
        steps: [
          { kind: "ramp", seconds: 108, from: 0.5, to: 1 },
          { kind: "steady", seconds: 36, from: 0.5, to: 0.5 },
        ],
      },
      { kind: "free", seconds: 600, from: 0.5, to: 0.5 },
    ];
    expect(workoutSeconds(blocks)).toBe(996);
    expect(workoutTss(blocks)).toBe(5.75);
  });

  test("limits time labels even for a very long workout", () => {
    const axis = axisSeconds(1_000_000_000_000);
    expect(axis / axisTickStep(axis)).toBeLessThanOrEqual(12);
    expect(axisTickStep(3600)).toBe(600);
    expect(axisTickStep(7200)).toBe(1200);
    expect(axisTickStep(10800)).toBe(1800);
  });
});
