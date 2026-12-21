import { Profile } from "@garmin/fitsdk";
import { expect, test } from "bun:test";

import {
  applyEnhancements,
  decodeFit,
  encodeFit,
  type OrderedMesg,
  trimFit,
} from "../src/fit.js";

const n = Profile.MesgNum;
const at = (s: number): Date => new Date(Date.UTC(2025, 0, 1) + s * 1000);

test("each lap and session uses the power in its own output records", () => {
  const ordered: OrderedMesg[] = [
    { mesgNum: n.FILE_ID, mesg: { type: "activity", timeCreated: at(0) } },
    ...[0, 1, 2, 3, 6, 7].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), power: 50 },
    })),
    ...[
      [0, 1],
      [2, 3],
      [6, 7],
    ].map(([start, end]) => ({
      mesgNum: n.LAP,
      mesg: { startTime: at(start), timestamp: at(end), normalizedPower: 500 },
    })),
    ...[
      [0, 3],
      [6, 7],
    ].map(([start, end]) => ({
      mesgNum: n.SESSION,
      mesg: {
        startTime: at(start),
        timestamp: at(start),
        totalElapsedTime: end - start,
        normalizedPower: 500,
      },
    })),
  ];
  applyEnhancements(ordered, {
    verdicts: new Map(),
    smooth: false,
    powers: [100, undefined, 0, 150, 200, 200],
    powerStats: { avgPower: 130, maxPower: 200 },
  });
  const { messages } = decodeFit(encodeFit(ordered));
  expect(messages.lapMesgs).toMatchObject([
    { avgPower: 75, maxPower: 100 },
    { avgPower: 75, maxPower: 150 },
    { avgPower: 200, maxPower: 200 },
  ]);
  expect(messages.sessionMesgs).toMatchObject([
    { avgPower: 75, maxPower: 150 },
    { avgPower: 200, maxPower: 200 },
  ]);
  for (const summary of [...messages.lapMesgs, ...messages.sessionMesgs]) {
    expect(summary.normalizedPower).toBeUndefined();
  }
});

test("explicit session stats still work without per-record powers", () => {
  const session: OrderedMesg = {
    mesgNum: n.SESSION,
    mesg: { normalizedPower: 500 },
  };
  applyEnhancements([session], {
    verdicts: new Map(),
    smooth: false,
    powers: null,
    powerStats: { avgPower: 100, maxPower: 120 },
  });
  expect(session.mesg).toEqual({ avgPower: 100, maxPower: 120 });
});

test("a complete session without durations uses the timer for the activity", () => {
  const ordered: OrderedMesg[] = [
    ...[0, 10].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t) },
    })),
    ...[
      ["start", 0],
      ["stop", 4],
      ["start", 6],
    ].map(([eventType, time]) => ({
      mesgNum: n.EVENT,
      mesg: { event: "timer", eventType, timestamp: at(Number(time)) },
    })),
    { mesgNum: n.SESSION, mesg: { startTime: at(0), timestamp: at(10) } },
    { mesgNum: n.ACTIVITY, mesg: { timestamp: at(10) } },
  ];
  const result = trimFit(ordered, at(0), at(10));
  expect(result.at(-1)?.mesg.totalTimerTime).toBe(8);
  expect(result.at(-2)?.mesg).toMatchObject({
    totalElapsedTime: 10,
    totalTimerTime: 8,
  });
});

test("a partial session can derive the timer ratio from its timestamps", () => {
  const ordered: OrderedMesg[] = [
    ...[0, 5, 10].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t) },
    })),
    {
      mesgNum: n.SESSION,
      mesg: { startTime: at(0), timestamp: at(10), totalTimerTime: 8 },
    },
  ];
  expect(trimFit(ordered, at(0), at(5)).at(-1)?.mesg.totalTimerTime).toBe(4);
});

test("FIT retains enhanced speeds that exceed the legacy field range", () => {
  const ordered: OrderedMesg[] = [
    { mesgNum: n.FILE_ID, mesg: { type: "activity", timeCreated: at(0) } },
    ...[0, 1, 2].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), distance: 80 * t, enhancedSpeed: 80 },
    })),
    { mesgNum: n.SESSION, mesg: { startTime: at(0), timestamp: at(2) } },
  ];
  const { messages } = decodeFit(encodeFit(trimFit(ordered, at(0), at(1))));
  expect(messages.sessionMesgs[0]).toMatchObject({
    enhancedAvgSpeed: 80,
    enhancedMaxSpeed: 80,
  });
});

test("a lap boundary between samples does not lose distance", () => {
  const ordered: OrderedMesg[] = [
    ...[0, 2, 4, 6, 8, 10].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), distance: t * 5 },
    })),
    { mesgNum: n.LAP, mesg: { startTime: at(0), timestamp: at(5) } },
    { mesgNum: n.LAP, mesg: { startTime: at(5), timestamp: at(10) } },
    { mesgNum: n.SESSION, mesg: { startTime: at(0), timestamp: at(10) } },
  ];
  const result = trimFit(ordered, at(2), at(8));
  expect(result.slice(-3).map((entry) => entry.mesg.totalDistance)).toEqual([
    15, 15, 30,
  ]);
});

test("the full start retains distance before the first record", () => {
  const ordered: OrderedMesg[] = [
    ...[2, 4, 6].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), distance: t * 5 },
    })),
    { mesgNum: n.SESSION, mesg: { startTime: at(0), timestamp: at(6) } },
  ];
  const result = trimFit(ordered, at(0), at(4));
  expect(result[0].mesg.distance).toBe(10);
  expect(result[1].mesg.distance).toBe(20);
  expect(result[2].mesg.totalDistance).toBe(20);
});

test("a shared boundary counts once and the last retained record counts", () => {
  const ordered: OrderedMesg[] = [
    ...[0, 1, 2, 3, 4].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), power: t * 10 },
    })),
    { mesgNum: n.LAP, mesg: { startTime: at(0), timestamp: at(2) } },
    { mesgNum: n.LAP, mesg: { startTime: at(2), timestamp: at(4) } },
  ];
  const both = trimFit(ordered, at(1), at(3));
  expect(both.slice(-2).map((entry) => entry.mesg.avgPower)).toEqual([10, 25]);
  const first = trimFit(ordered, at(1), at(2));
  expect(first.at(-1)?.mesg.avgPower).toBe(15);
});

test("a missing session start follows from the end and elapsed time", () => {
  const ordered: OrderedMesg[] = [
    ...[0, 1, 2, 3].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), distance: t * 5 },
    })),
    ...[1, 3].map((t) => ({
      mesgNum: n.SESSION,
      mesg: { timestamp: at(t), totalElapsedTime: 1 },
    })),
  ];
  applyEnhancements(ordered, {
    verdicts: new Map(),
    smooth: false,
    powers: [100, 100, 200, 200],
    powerStats: null,
  });
  const result = trimFit(ordered, at(0), at(3));
  expect(result.slice(-2).map((entry) => entry.mesg.avgPower)).toEqual([
    100, 200,
  ]);
  expect(result.at(-1)?.mesg.startTime).toEqual(at(2));
});
