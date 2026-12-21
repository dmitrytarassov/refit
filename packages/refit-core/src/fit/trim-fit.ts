import { Profile } from "@garmin/fitsdk";

import type { OrderedMesg } from "./ordered-mesg.js";
import { summaryStartTime } from "./summary-start-time.js";
import { trimSummaries } from "./trim-summaries.js";
import { timerTransitions } from "./trim-timer.js";

export function trimFit(
  ordered: OrderedMesg[],
  start: Date,
  end: Date,
): OrderedMesg[] {
  const from = start.getTime();
  const to = end.getTime();
  const nums = Profile.MesgNum;
  const records = ordered
    .filter(
      ({ mesgNum, mesg }) =>
        mesgNum === nums.RECORD &&
        mesg.timestamp >= start &&
        mesg.timestamp <= end,
    )
    .map(({ mesg }) => mesg)
    .sort((a, b) => +a.timestamp - +b.timestamp);
  if (
    records.length < 2 ||
    +records[0].timestamp >= +records[records.length - 1].timestamp
  ) {
    throw new RangeError("Select two distinct record timestamps.");
  }

  const distances = records.filter((r) => Number.isFinite(r.distance));
  const firstSession = ordered.find(({ mesgNum }) => mesgNum === nums.SESSION);
  const origin = firstSession && summaryStartTime(firstSession.mesg);
  if (
    origin &&
    distances.length &&
    origin >= start &&
    origin < distances[0].timestamp
  ) {
    distances.unshift({ timestamp: origin, distance: 0 });
  }
  const distanceOffset = distances[0]?.distance ?? 0;
  const events = timerTransitions(ordered);
  const output: OrderedMesg[] = [];
  const summaries = trimSummaries(ordered, { records, events, distances }, [
    start,
    end,
  ]);
  const initiallyRunning = events.length > 0 && events[0].eventType !== "start";
  const atStart = events.findLast((event) => event.timestamp <= start);
  const beforeEnd = events.findLast((event) => event.timestamp < end);
  const runningAtStart = atStart
    ? atStart.eventType === "start"
    : initiallyRunning;
  const runningBeforeEnd = beforeEnd
    ? beforeEnd.eventType === "start"
    : initiallyRunning;
  for (const entry of ordered) {
    const { mesgNum, mesg } = entry;
    if (summaries.has(entry)) {
      const summary = summaries.get(entry);
      if (summary) {
        output.push({ mesgNum, mesg: summary });
      }
      continue;
    }
    let next = mesg;
    if (mesgNum === nums.RECORD) {
      if (!(mesg.timestamp >= start && mesg.timestamp <= end)) {
        continue;
      }
      if (mesg === records[0] && runningAtStart) {
        output.push({
          mesgNum: nums.EVENT,
          mesg: { event: "timer", eventType: "start", timestamp: start },
        });
      }
      if (typeof mesg.distance === "number") {
        next = {
          ...mesg,
          distance: Math.max(0, mesg.distance - distanceOffset),
        };
      }
    } else if (
      mesgNum === nums.EVENT &&
      mesg.event === "timer" &&
      (+mesg.timestamp === from || +mesg.timestamp === to)
    ) {
      continue;
    } else if (mesgNum === nums.FILE_ID) {
      next = { ...mesg, timeCreated: start };
    } else if (
      mesgNum !== nums.DEVICE_INFO &&
      mesg.timestamp instanceof Date &&
      (mesg.timestamp < start || mesg.timestamp > end)
    ) {
      continue;
    }
    output.push({ mesgNum, mesg: next });
    if (
      mesgNum === nums.RECORD &&
      mesg === records.at(-1) &&
      runningBeforeEnd
    ) {
      output.push({
        mesgNum: nums.EVENT,
        mesg: { event: "timer", eventType: "stopAll", timestamp: end },
      });
    }
  }
  return output;
}
