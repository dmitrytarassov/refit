import type { FitFile, OrderedMesg } from "./ordered-mesg.js";
import { summaryStartTime } from "./summary-start-time.js";
import { timerTransitions, trimTimerSeconds } from "./trim-timer.js";

import type { FitRecord } from "../track/fit-record.js";
import { isSampleInterval } from "../track/is-sample-interval.js";
import { summaryEndTime } from "../track/summary-end-time.js";

function recordTotals(records: FitRecord[]): {
  first?: number;
  last?: number;
  span: number;
  pauses: number;
  distance: number;
} {
  let first: number | undefined;
  let last = -Infinity;
  let pauses = 0;
  let distance = 0;
  for (const record of records) {
    const meters = record.distance;
    if (meters != null && Number.isFinite(meters) && meters >= 0) {
      distance = meters;
    }
    const time = Number(record.timestamp);
    if (!Number.isFinite(time) || time <= last) {
      continue;
    }
    const gap = (time - last) / 1000;
    if (first == null) {
      first = time;
    } else if (!isSampleInterval(gap)) {
      pauses += gap;
    }
    last = time;
  }
  if (first == null) {
    return { span: 0, pauses, distance };
  }
  const span = (last - first) / 1000;
  return { first, last, span, pauses, distance };
}

export function rideTotals({ messages, ordered }: FitFile): {
  durationSec: number;
  timerSec: number;
  distanceM: number;
} {
  const sessions: OrderedMesg["mesg"][] = messages.sessionMesgs ?? [];
  const sum = (field: string): number | undefined => {
    if (!sessions.length) {
      return undefined;
    }
    let total = 0;
    for (const session of sessions) {
      const value = session[field];
      if (!Number.isFinite(value) || value < 0) {
        return undefined;
      }
      total += value;
    }
    return total;
  };
  const { first, last, span, pauses, distance } = recordTotals(
    messages.recordMesgs ?? [],
  );
  const eventTime = (): number | undefined => {
    const events = timerTransitions(ordered);
    if (!events.length) {
      return undefined;
    }
    const start = summaryStartTime(sessions[0] ?? {})?.getTime() ?? first;
    const end = summaryEndTime(sessions.at(-1) ?? {}) ?? last;
    if (start == null || end == null || end <= start) {
      return undefined;
    }
    return trimTimerSeconds(events, start, end, {});
  };
  const timerTime = (): number | undefined => {
    const timer =
      sum("totalTimerTime") ?? messages.activityMesgs?.[0]?.totalTimerTime;
    return Number.isFinite(timer) && timer >= 0 ? timer : eventTime();
  };
  const reported = timerTime();
  const durationSec = sum("totalElapsedTime") ?? Math.max(span, reported ?? 0);
  const timerSec = Math.min(
    durationSec,
    reported ?? (pauses ? span - pauses : durationSec),
  );
  return { durationSec, timerSec, distanceM: sum("totalDistance") ?? distance };
}
