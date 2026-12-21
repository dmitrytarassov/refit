import { Profile } from "@garmin/fitsdk";
import { expect, test } from "bun:test";

import { decodeFit, encodeFit, trimFit, type OrderedMesg } from "../src/fit.js";

test("trimming keeps the sensor records, clips the timer and renumbers laps", () => {
  const at = (s: number): Date => new Date(Date.UTC(2025, 1, 1) + 1000 * s);
  const n = Profile.MesgNum;
  const ordered: OrderedMesg[] = [
    { mesgNum: n.FILE_ID, mesg: { type: "activity", timeCreated: at(0) } },
    {
      mesgNum: n.EVENT,
      mesg: { event: "timer", eventType: "start", timestamp: at(0) },
    },
  ];
  for (let i = 0; i <= 8; i++) {
    ordered.push({
      mesgNum: n.RECORD,
      mesg: {
        timestamp: at(i),
        distance: i * 5,
        power: i * 10,
        heartRate: 120 + i,
      },
    });
    if (i === 3 || i === 5) {
      ordered.push({
        mesgNum: n.EVENT,
        mesg: {
          event: "timer",
          eventType: i === 3 ? "stopAll" : "start",
          timestamp: at(i),
        },
      });
    }
    if (i === 2 || i === 8) {
      ordered.push({
        mesgNum: n.LAP,
        mesg: {
          startTime: at(i === 2 ? 0 : 2),
          timestamp: at(i),
          totalCalories: 80,
        },
      });
    }
  }
  ordered.push(
    {
      mesgNum: n.SESSION,
      mesg: {
        startTime: at(0),
        timestamp: at(8),
        sport: "cycling",
        totalCalories: 100,
      },
    },
    { mesgNum: n.ACTIVITY, mesg: { timestamp: at(8), numSessions: 1 } },
  );
  const saved = decodeFit(encodeFit(trimFit(ordered, at(2), at(7))));
  expect(saved.errors).toEqual([]);
  expect(
    saved.messages.recordMesgs.map((r: { distance: number }) => r.distance),
  ).toEqual([0, 5, 10, 15, 20, 25]);
  expect(saved.messages.recordMesgs[0]).toMatchObject({
    timestamp: at(2),
    power: 20,
    heartRate: 122,
  });
  expect(saved.messages.sessionMesgs[0]).toMatchObject({
    startTime: at(2),
    timestamp: at(7),
    totalElapsedTime: 5,
    totalTimerTime: 3,
    totalDistance: 25,
    avgPower: 45,
    maxPower: 70,
    firstLapIndex: 0,
    numLaps: 1,
  });
  expect(saved.messages.lapMesgs).toHaveLength(1);
  expect(saved.messages.lapMesgs[0]).toMatchObject({
    messageIndex: 0,
    totalTimerTime: 3,
  });
  expect(saved.messages.activityMesgs[0]).toMatchObject({
    totalTimerTime: 3,
    timestamp: at(7),
  });
  expect(saved.messages.sessionMesgs[0].totalCalories).toBeUndefined();
  expect(
    saved.messages.eventMesgs.map((e: { eventType: string }) => e.eventType),
  ).toEqual(["start", "stopAll", "start", "stopAll"]);
  const second = decodeFit(encodeFit(trimFit(saved.ordered, at(3), at(6))));
  expect(second.messages.sessionMesgs[0]).toMatchObject({
    totalDistance: 15,
    totalTimerTime: 1,
  });
  expect(
    ordered.find(
      (entry) => entry.mesgNum === n.RECORD && +entry.mesg.timestamp === +at(2),
    )?.mesg.distance,
  ).toBe(10);
  expect(() => trimFit(ordered, at(3), at(3))).toThrow();
});

test("a MyWhoosh session can stamp its start as its end", () => {
  const at = (s: number): Date => new Date(Date.UTC(2026, 0, 1) + s * 1000);
  const n = Profile.MesgNum;
  const summary = {
    startTime: at(0),
    timestamp: at(0),
    totalElapsedTime: 12,
    totalTimerTime: 12,
    sport: "cycling",
  };
  const ordered: OrderedMesg[] = [
    { mesgNum: n.FILE_ID, mesg: { type: "activity", timeCreated: at(0) } },
    ...[0, 4, 8, 12].map((t) => ({
      mesgNum: n.RECORD,
      mesg: { timestamp: at(t), distance: t * 4 },
    })),
    { mesgNum: n.LAP, mesg: { ...summary, timestamp: at(12) } },
    { mesgNum: n.SESSION, mesg: summary },
    { mesgNum: n.ACTIVITY, mesg: { numSessions: 1, timestamp: at(0) } },
  ];
  for (const [start, end] of [
    [0, 8],
    [4, 12],
    [0, 12],
  ]) {
    const { messages } = decodeFit(
      encodeFit(trimFit(ordered, at(start), at(end))),
    );
    expect(messages.sessionMesgs).toHaveLength(1);
    expect(messages.sessionMesgs[0]).toMatchObject({
      sport: "cycling",
      startTime: at(start),
      timestamp: at(end),
      totalElapsedTime: end - start,
      totalTimerTime: end - start,
      numLaps: 1,
    });
    expect(messages.activityMesgs[0]).toMatchObject({
      numSessions: 1,
      timestamp: at(end),
    });
  }
});
