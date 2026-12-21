import { Profile } from "@garmin/fitsdk";
import { expect, test } from "bun:test";

import { rideTotals } from "../src/fit.js";

const records = [0, 10, 1000, 1010].map((t) => ({
  timestamp: new Date(t * 1000),
}));

test("the timer excludes a gap between sessions only once", () => {
  const sessionMesgs = [{ totalElapsedTime: 10 }, { totalElapsedTime: 10 }];
  expect(
    rideTotals({
      messages: { recordMesgs: records, sessionMesgs },
      ordered: [],
      errors: [],
    }),
  ).toMatchObject({
    durationSec: 20,
    timerSec: 20,
  });
  expect(
    rideTotals({ messages: { recordMesgs: records }, ordered: [], errors: [] }),
  ).toMatchObject({
    durationSec: 1010,
    timerSec: 20,
  });
});

test("the timer cannot exceed elapsed time", () => {
  expect(
    rideTotals({
      messages: {
        recordMesgs: records.slice(0, 2),
        sessionMesgs: [{ totalTimerTime: 11 }],
      },
      ordered: [],
      errors: [],
    }),
  ).toMatchObject({ durationSec: 11, timerSec: 11 });
  expect(
    rideTotals({
      messages: {
        recordMesgs: records,
        sessionMesgs: [{ totalElapsedTime: 12, totalTimerTime: 90 }],
      },
      ordered: [],
      errors: [],
    }),
  ).toMatchObject({ durationSec: 12, timerSec: 12 });
});

test("timer events supply missing timer time even for short pauses", () => {
  const eventMesgs = [0, 4, 6, 10].map((s, i) => ({
    event: "timer",
    eventType: i % 2 === 0 ? "start" : "stopAll",
    timestamp: new Date(s * 1000),
  }));
  expect(
    rideTotals({
      messages: { recordMesgs: records.slice(0, 2), eventMesgs },
      ordered: eventMesgs.map((mesg) => ({
        mesgNum: Profile.MesgNum.EVENT,
        mesg,
      })),
      errors: [],
    }),
  ).toMatchObject({ durationSec: 10, timerSec: 8 });
});
