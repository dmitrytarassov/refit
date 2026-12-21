import { Profile } from "@garmin/fitsdk";

import type { OrderedMesg } from "./ordered-mesg.js";
import { summaryIntervals } from "./summary-intervals.js";
import { trimSummary } from "./trim-summary.js";
import { trimTimerSeconds } from "./trim-timer.js";

function distanceAt(distances: OrderedMesg["mesg"][], time: number): number {
  const left = distances.findLast((r) => +r.timestamp <= time);
  const right = distances.find((r) => +r.timestamp >= time);
  if (!left || !right || +left.timestamp === +right.timestamp) {
    return (left ?? right)?.distance;
  }
  const progress =
    (time - +left.timestamp) / (+right.timestamp - +left.timestamp);
  return left.distance + progress * (right.distance - left.distance);
}

export function trimSummaries(
  ordered: OrderedMesg[],
  {
    records,
    events,
    distances,
  }: {
    records: OrderedMesg["mesg"][];
    events: OrderedMesg["mesg"][];
    distances: OrderedMesg["mesg"][];
  },
  [start, end]: [Date, Date],
): Map<OrderedMesg, OrderedMesg["mesg"] | undefined> {
  const nums = Profile.MesgNum;
  const updated = new Map<OrderedMesg, OrderedMesg["mesg"] | undefined>();
  const laps: OrderedMesg["mesg"][] = [];
  const sessions: OrderedMesg["mesg"][] = [];
  for (const kind of [nums.LAP, nums.SESSION]) {
    for (const interval of summaryIntervals(ordered, kind, records, +end)) {
      const { entry, samples } = interval;
      const { mesg } = entry;
      const lo = Math.max(+start, interval.start);
      const hi = Math.min(+end, interval.end);
      if (hi <= lo) {
        updated.set(entry, undefined);
        continue;
      }
      const complete = lo === interval.start && hi === interval.end;
      const next = complete
        ? {
            ...mesg,
            startTime: new Date(lo),
            timestamp: new Date(hi),
            totalElapsedTime: mesg.totalElapsedTime ?? (hi - lo) / 1000,
            totalTimerTime:
              mesg.totalTimerTime ?? trimTimerSeconds(events, lo, hi, mesg),
          }
        : trimSummary(mesg, samples, events, {
            start: lo,
            end: hi,
            distance: distances.length
              ? Math.max(
                  0,
                  distanceAt(distances, hi) - distanceAt(distances, lo),
                )
              : undefined,
          });
      const group = kind === nums.LAP ? laps : sessions;
      next.messageIndex = group.length;
      group.push(next);
      updated.set(entry, next);
    }
  }
  for (const session of sessions) {
    const children = laps.filter(
      (lap) =>
        lap.startTime >= session.startTime &&
        lap.timestamp <= session.timestamp,
    );
    session.firstLapIndex = children[0]?.messageIndex ?? 0;
    session.numLaps = children.length;
  }
  for (const entry of ordered.filter(
    ({ mesgNum }) => mesgNum === nums.ACTIVITY,
  )) {
    const { mesg } = entry;
    const next: OrderedMesg["mesg"] = {
      ...mesg,
      timestamp: end,
      numSessions: sessions.length,
      totalTimerTime: sessions.length
        ? sessions.reduce((total, session) => total + session.totalTimerTime, 0)
        : trimTimerSeconds(events, +start, +end, mesg),
    };
    if (
      typeof mesg.localTimestamp === "number" &&
      mesg.timestamp instanceof Date
    ) {
      next.localTimestamp =
        mesg.localTimestamp + (+end - +mesg.timestamp) / 1000;
    }
    updated.set(entry, next);
  }
  return updated;
}
