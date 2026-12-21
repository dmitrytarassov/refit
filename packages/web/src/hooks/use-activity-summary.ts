import { useT } from "./use-translation";

import { formatDistance, formatDuration } from "../fit/format-metrics";
import type { Activity } from "../types/activity";
import type { ActivityMeta } from "../types/activity-meta";
import type { ActivityMetrics } from "../types/activity-metrics";

export function useActivitySummary(activity: Activity): {
  meta: ActivityMeta;
  metrics: ActivityMetrics;
} {
  const { t } = useT();
  const fileId = activity.fit.messages.fileIdMesgs?.[0];
  const session = activity.fit.messages.sessionMesgs?.[0];

  const timeCreated: Date | undefined =
    fileId?.timeCreated ?? activity.records[0]?.timestamp;
  const manufacturer: unknown = fileId?.manufacturer;
  const product: unknown =
    fileId?.productName ?? fileId?.garminProduct ?? fileId?.product;
  const deviceParts = [manufacturer, product]
    .filter((p) => p != null)
    .map(String);

  const meta: ActivityMeta = {
    fileName: activity.fileName,
    sport: session?.sport != null ? String(session.sport) : undefined,
    dateLabel: timeCreated?.toLocaleString(t.locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    deviceLabel: deviceParts.length ? deviceParts.join(" ") : undefined,
  };

  const {
    durationSec: durationSeconds,
    timerSec: movingSeconds,
    distanceM: distanceMeters,
  } = activity.totals;

  let maxSpeed = 0;
  let hrSum = 0;
  let hrCount = 0;
  for (const [i, r] of activity.records.entries()) {
    const spd = activity.speeds[i];
    if (typeof spd === "number" && spd > maxSpeed) {
      maxSpeed = spd;
    }
    if (typeof r.heartRate === "number") {
      hrSum += r.heartRate;
      hrCount += 1;
    }
  }

  const metrics: ActivityMetrics = {
    durationLabel: formatDuration(durationSeconds),
    movingLabel: formatDuration(movingSeconds),
    distanceLabel: formatDistance(distanceMeters, t.common.units.km),
    avgPower: activity.powerStats?.avgPower,
    normalizedPower: activity.powerStats?.normalizedPower,
    avgSpeedKmh:
      movingSeconds > 0 && distanceMeters > 0
        ? Math.round((distanceMeters / movingSeconds) * 36) / 10
        : undefined,
    maxSpeedKmh: maxSpeed > 0 ? Math.round(maxSpeed * 36) / 10 : undefined,
    avgHeartRate: hrCount > 0 ? Math.round(hrSum / hrCount) : undefined,
  };

  return { meta, metrics };
}
