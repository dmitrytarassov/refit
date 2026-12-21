import { computeTss, estimateFtp } from "refit-core";

import type { RideRow } from "./ride-row";

import { downsamplePoints } from "../fit/downsample-points";
import { routePoints } from "../fit/route-points";
import type { Activity } from "../types/activity";

export function buildRideRow(activity: Activity): Omit<RideRow, "id"> {
  const { durationSec, timerSec, distanceM } = activity.totals;
  const ftp = estimateFtp(activity.curve);
  const np = activity.powerStats?.normalizedPower;
  return {
    fileName: activity.fileName,
    title: activity.title,
    createdAt:
      activity.records.find((r) => r.timestamp)?.timestamp?.getTime() ??
      Date.now(),
    durationSec,
    timerSec,
    distanceM,
    avgPower: activity.powerStats?.avgPower,
    normalizedPower: np,
    ftpWatts: ftp?.watts,
    tss:
      ftp != null && np != null
        ? computeTss(timerSec, np, ftp.watts)
        : undefined,
    settings: activity.settings,
    track: downsamplePoints(routePoints(activity), 200),
    file: activity.file,
  };
}
