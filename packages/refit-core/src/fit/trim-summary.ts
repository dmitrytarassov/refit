import type { OrderedMesg } from "./ordered-mesg.js";
import { trimTimerSeconds } from "./trim-timer.js";

import { sessionPowerStats } from "../power/session-stats.js";

function setSpeed(
  result: OrderedMesg["mesg"],
  kind: "AvgSpeed" | "MaxSpeed",
  value: number,
): void {
  // The SDK expands the legacy uint16 field over the enhanced value on read.
  if (Math.round(value * 1000) < 0xffff) {
    result[kind === "AvgSpeed" ? "avgSpeed" : "maxSpeed"] = value;
  }
  result[`enhanced${kind}`] = value;
}

export function trimSummary(
  source: OrderedMesg["mesg"],
  records: OrderedMesg["mesg"][],
  events: OrderedMesg["mesg"][],
  {
    start,
    end,
    distance,
  }: {
    start: number;
    end: number;
    distance: number | undefined;
  },
): OrderedMesg["mesg"] {
  const result: OrderedMesg["mesg"] = {};
  for (const key of [
    "sport",
    "subSport",
    "event",
    "eventType",
    "eventGroup",
    "lapTrigger",
    "intensity",
    "trigger",
  ]) {
    if (source[key] != null) {
      result[key] = source[key];
    }
  }
  result.startTime = new Date(start);
  result.timestamp = new Date(end);
  result.totalElapsedTime = (end - start) / 1000;
  result.totalTimerTime = trimTimerSeconds(events, start, end, source);
  const first = records[0];
  const last = records.at(-1);
  if (distance != null) {
    result.totalDistance = distance;
    if (result.totalTimerTime > 0) {
      setSpeed(result, "AvgSpeed", distance / result.totalTimerTime);
    }
  }
  for (const [prefix, record] of [
    ["start", first],
    ["end", last],
  ] as const) {
    if (record?.positionLat != null && record.positionLong != null) {
      result[`${prefix}PositionLat`] = record.positionLat;
      result[`${prefix}PositionLong`] = record.positionLong;
    }
  }
  for (const [key, suffix] of [
    ["heartRate", "HeartRate"],
    ["cadence", "Cadence"],
    ["temperature", "Temperature"],
  ]) {
    const values = records.flatMap((r) =>
      typeof r[key] === "number" ? [r[key]] : [],
    );
    if (values.length) {
      result[`avg${suffix}`] = Math.round(
        values.reduce((sum, value) => sum + value, 0) / values.length,
      );
      result[`max${suffix}`] = values.reduce((max, value) =>
        Math.max(max, value),
      );
    }
  }
  const speeds = records.flatMap((r) => r.enhancedSpeed ?? r.speed ?? []);
  if (speeds.length) {
    setSpeed(
      result,
      "MaxSpeed",
      speeds.reduce((max, value) => Math.max(max, value)),
    );
  }
  Object.assign(result, sessionPowerStats(records, []));
  return result;
}
