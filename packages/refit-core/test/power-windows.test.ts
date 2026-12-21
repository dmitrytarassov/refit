import { expect, test } from "bun:test";

import {
  computePowerZones,
  computeTss,
  estimateFtp,
  normalizedPowerW,
  powerCurve,
  sessionPowerStats,
} from "../src/index.js";

function ride(seconds: number[]): Array<{ timestamp: Date }> {
  return seconds.map((t) => ({ timestamp: new Date(t * 1000) }));
}

test("NP uses every complete 30-second window exactly once", () => {
  const samples = Array.from({ length: 30 }, (_, t) => ({ t, p: 100 }));
  expect(normalizedPowerW(samples)).toBeCloseTo(100);
  samples.push({ t: 30, p: 400 });
  expect(normalizedPowerW(samples)).toBeCloseTo(
    ((100 ** 4 + 110 ** 4) / 2) ** 0.25,
  );
});

test("a short sampling interval holds power until the next sample", () => {
  const times = [0, 5, 10, 15, 20, 25, 29];
  const watts = [100, 100, 100, 300, 300, 300, 300];
  const records = ride(times);
  expect(sessionPowerStats(records, watts)).toEqual({
    avgPower: 200,
    maxPower: 300,
    normalizedPower: 200,
  });
  const curve = powerCurve(records, watts);
  expect(curve.at(-1)).toEqual({ durationSec: 30, watts: 200 });
  expect(curve.find((p) => p.durationSec === 15)?.watts).toBe(300);
});

test("pauses and missing power interrupt the effort", () => {
  expect(
    normalizedPowerW([
      { t: 0, p: 300 },
      { t: 1500, p: 200 },
    ]),
  ).toBeNull();
  const records = ride([0, 1, 1500, 1501]);
  const curve = powerCurve(records, [100, 100, 300, 300]);
  expect(curve.at(-1)).toEqual({ durationSec: 2, watts: 300 });
  expect(estimateFtp(curve)).toBeNull();
  expect(powerCurve(records, [])).toEqual([]);
  expect(powerCurve(ride([0, 1, 2]), [0, undefined, 200])).toEqual([
    { durationSec: 1, watts: 200 },
  ]);
});

test("the best two seconds cannot borrow a higher three-second average", () => {
  const curve = powerCurve(ride([0, 1, 2]), [300, 0, 300]);
  expect(curve.map((point) => point.watts)).toEqual([300, 150, 200]);
});

test("a repeated timestamp counts once and reverse timestamps cannot allocate a negative array", () => {
  expect(powerCurve(ride([3, 3, 4, 0]), [100, 200, 200, 100])).toEqual([
    { durationSec: 1, watts: 200 },
    { durationSec: 2, watts: 200 },
  ]);
  expect(sessionPowerStats(ride([3, 3, 4]), [100, 200, 200])?.avgPower).toBe(
    200,
  );
});

test("invalid metrics cannot produce zero FTP or non-finite load and zone values", () => {
  for (const watts of [0, -1, NaN, Infinity]) {
    expect(estimateFtp([{ durationSec: 1200, watts }])).toBeNull();
    expect(computePowerZones(ride([0, 1]), [100, 100], watts)).toEqual([]);
    expect(computeTss(3600, 100, watts)).toBe(0);
    expect(computeTss(3600, watts, 100)).toBe(0);
    expect(computeTss(watts, 100, 100)).toBe(0);
  }
  expect(
    computePowerZones(ride([0, NaN, 1]), [100, 100, 100], 200)[0].seconds,
  ).toBe(0);
});

test("the session, power curve and zones keep sensor zeros and fill only gaps", () => {
  const values = [0, undefined, 300, 100];
  const records = ride([0, 1, 2, 3]).map((r, i) => ({
    ...r,
    power: values[i],
  }));
  const estimates = [900, 200, 900, 900];
  expect(sessionPowerStats(records, estimates)).toEqual({
    avgPower: 150,
    maxPower: 300,
  });
  expect(powerCurve(records, estimates).map((p) => p.watts)).toEqual([
    300, 250, 200,
  ]);
  expect(
    computePowerZones(records, estimates, 200).map((z) => z.seconds),
  ).toEqual([1, 0, 0, 1, 0, 1, 0]);
});

test("TSS rounds an exact half point up", () => {
  expect(computeTss(1800, 175, 250)).toBe(25);
});

test("the model replaces a non-finite sensor value with its estimate", () => {
  const records = ride(Array.from({ length: 30 }, (_, i) => i)).map((r, i) => ({
    ...r,
    power: i === 15 ? NaN : 200,
  }));
  const estimates = records.map(() => 200);
  expect(sessionPowerStats(records, estimates)?.normalizedPower).toBe(200);
  expect(powerCurve(records, estimates).at(-1)).toEqual({
    durationSec: 30,
    watts: 200,
  });
  expect(computePowerZones(records, estimates, 200)[3].seconds).toBe(29);
});

test("recording dates years apart do not allocate the intervening seconds", () => {
  expect(powerCurve(ride([0, 1, 4000000000]), [150, 150, 300])).toEqual([
    { durationSec: 1, watts: 300 },
    { durationSec: 2, watts: 150 },
  ]);
});

test("a second record in the same second cannot erase the meter reading", () => {
  const values = Array.from({ length: 30 }, (_, i) => ({
    timestamp: new Date(i * 1000),
    power: 200,
  }));
  for (const estimate of [undefined, 900]) {
    const records = [
      ...values.slice(0, 16),
      { timestamp: values[15].timestamp },
      ...values.slice(16),
    ];
    const estimates = records.map(() => estimate);
    expect(sessionPowerStats(records, estimates)?.normalizedPower).toBe(200);
    expect(powerCurve(records, estimates).at(-1)).toEqual({
      durationSec: 30,
      watts: 200,
    });
    expect(computePowerZones(records, estimates, 200)[3].seconds).toBe(29);
  }
});
