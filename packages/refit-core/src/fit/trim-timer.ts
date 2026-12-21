import { Profile } from "@garmin/fitsdk";

import type { OrderedMesg } from "./ordered-mesg.js";

export function timerTransitions(
  ordered: OrderedMesg[],
): OrderedMesg["mesg"][] {
  return ordered
    .filter(
      ({ mesgNum, mesg }) =>
        mesgNum === Profile.MesgNum.EVENT &&
        mesg.event === "timer" &&
        mesg.timestamp instanceof Date &&
        Number.isFinite(mesg.timestamp.getTime()) &&
        (mesg.eventType === "start" ||
          String(mesg.eventType).startsWith("stop")),
    )
    .map(({ mesg }) => mesg)
    .sort((a, b) => +a.timestamp - +b.timestamp);
}

export function trimTimerSeconds(
  events: OrderedMesg["mesg"][],
  start: number,
  end: number,
  summary: OrderedMesg["mesg"],
): number {
  const elapsed = (end - start) / 1000;
  if (!events.length) {
    const originalElapsed =
      summary.totalElapsedTime ??
      (+summary.timestamp - +summary.startTime) / 1000;
    const fraction =
      originalElapsed > 0 && Number.isFinite(summary.totalTimerTime)
        ? summary.totalTimerTime / originalElapsed
        : 1;
    return elapsed * Math.min(1, Math.max(0, fraction));
  }
  let running = events[0].eventType !== "start";
  let cursor = start;
  let activeMs = 0;
  for (const event of events) {
    const time = event.timestamp.getTime();
    if (time > end) {
      break;
    }
    if (running && time > cursor) {
      activeMs += time - cursor;
    }
    cursor = Math.max(cursor, time);
    running = event.eventType === "start";
  }
  return (activeMs + (running ? end - cursor : 0)) / 1000;
}
