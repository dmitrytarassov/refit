import { acceleration } from "./acceleration.js";
import { assertPowerConfig } from "./assert-power-config.js";
import { deriveGrades } from "./derive-grades.js";
import { fillSeries } from "./fill-series.js";
import { pointPowerW } from "./point-power.js";
import type { PowerConfig } from "./power-config.js";

import { hampelSpeeds } from "../filters/hampel-speed.js";
import { median3 } from "../filters/median3.js";
import type { FitRecord } from "../track/fit-record.js";
import { isSampleInterval } from "../track/is-sample-interval.js";

function* continuousSegments(records: FitRecord[]): Generator<FitRecord[]> {
  let start = 0;
  for (let i = 1; i < records.length; i++) {
    const dt = Number(records[i].timestamp) - Number(records[i - 1].timestamp);
    if (isSampleInterval(dt / 1000)) {
      continue;
    }
    yield records.slice(start, i);
    start = i;
  }
  if (start < records.length) {
    yield records.slice(start);
  }
}

export function estimatePowerProfile(
  records: FitRecord[],
  cfg: PowerConfig,
): {
  speeds: Array<number | undefined>;
  grades: Array<number | undefined>;
  powers: Array<number | undefined>;
} {
  assertPowerConfig(cfg);
  const speeds: Array<number | undefined> = [];
  const grades: Array<number | undefined> = [];
  const powers: Array<number | undefined> = [];
  const readFinite = (value?: number): number | undefined =>
    Number.isFinite(value) ? value : undefined;
  for (const segment of continuousSegments(records)) {
    const times = segment.map((r) => Number(r.timestamp) / 1000);
    const filtered = median3(
      hampelSpeeds(
        segment.map((r) => {
          const v = r.enhancedSpeed;
          if (v != null && Number.isFinite(v) && v >= 0) {
            return v;
          }
          return r.speed != null && Number.isFinite(r.speed) && r.speed >= 0
            ? r.speed
            : undefined;
        }),
      ),
    );
    const altitudes = fillSeries(
      segment.map(
        (r) => readFinite(r.enhancedAltitude) ?? readFinite(r.altitude),
      ),
      times,
    );
    const temperatures = fillSeries(
      segment.map((r) =>
        r.temperature != null &&
        Number.isFinite(r.temperature) &&
        r.temperature > -273.15
          ? r.temperature
          : undefined,
      ),
      times,
    );
    const slopes = deriveGrades(
      altitudes,
      segment.map((r) => r.distance),
    );

    const estimateAt = (j: number, grade?: number): number | undefined => {
      const speed = filtered[j];
      if (speed == null) {
        return undefined;
      }
      if (speed < 0.5 || segment[j].cadence === 0) {
        return 0;
      }
      const watts = pointPowerW(
        {
          speedMps: speed,
          accelMps2: acceleration(filtered, times, j),
          gradePercent: grade ?? 0,
          altitudeM: altitudes[j] ?? 0,
          tempC: temperatures[j] ?? 15,
        },
        cfg,
      );
      return Number.isFinite(watts)
        ? Math.min(Math.round(watts), 2000)
        : undefined;
    };
    for (const [j, record] of segment.entries()) {
      const grade = readFinite(record.grade) ?? slopes[j];
      speeds.push(filtered[j]);
      grades.push(grade);
      powers.push(estimateAt(j, grade));
    }
  }
  return { speeds, grades, powers };
}
