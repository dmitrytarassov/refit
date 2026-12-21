import type { FitRecord } from "./fit-record.js";
import type { GpsPoint, Track } from "./gps-point.js";

import { createProjection } from "../geo/create-projection.js";
import { semicirclesToDeg } from "../geo/semicircles.js";

function hasFix(
  record: FitRecord,
): record is FitRecord &
  Required<Pick<FitRecord, "positionLat" | "positionLong" | "timestamp">> {
  const { positionLat: lat, positionLong: lon, timestamp } = record;
  return (
    Number.isFinite(timestamp?.getTime()) &&
    lat != null &&
    Math.abs(lat) <= 2 ** 30 &&
    lon != null &&
    lon >= -(2 ** 31) &&
    lon < 0x7fffffff
  );
}

export function extractTrack(records: FitRecord[]): Track | null {
  const origin = records.find(hasFix);
  if (!origin) {
    return null;
  }

  const projection = createProjection(
    semicirclesToDeg(origin.positionLat),
    semicirclesToDeg(origin.positionLong),
  );
  const t0 = origin.timestamp.getTime();

  const points: GpsPoint[] = [];
  records.forEach((r, recordIndex) => {
    if (!hasFix(r)) {
      return;
    }
    const { x, y } = projection.toLocal(
      semicirclesToDeg(r.positionLat),
      semicirclesToDeg(r.positionLong),
    );
    points.push({
      recordIndex,
      t: (r.timestamp.getTime() - t0) / 1000,
      x,
      y,
      speed: [r.enhancedSpeed, r.speed].find(
        (v) => v != null && Number.isFinite(v) && v >= 0,
      ),
    });
  });
  return { points, projection };
}
