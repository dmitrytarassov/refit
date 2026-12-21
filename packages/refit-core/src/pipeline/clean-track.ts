import type { PipelineConfig } from "./pipeline-config.js";
import { DEFAULT_PIPELINE } from "./pipeline-defaults.js";
import type { CleanResult, Verdict } from "./verdict.js";

import { hampel } from "../filters/hampel.js";
import { kalmanRts } from "../filters/kalman-rts.js";
import { speedGate } from "../filters/speed-gate.js";
import { extractTrack } from "../track/extract-track.js";
import type { FitRecord } from "../track/fit-record.js";
import type { Track } from "../track/gps-point.js";

function gateTrack(
  records: FitRecord[],
  track: Track,
  cfg: PipelineConfig["speedGate"],
): { track: Track; rejected: Set<number> } {
  const rejected = cfg ? speedGate(track.points, cfg) : new Set<number>();
  const [first, second, third] = track.points;
  if (
    !cfg ||
    !third ||
    !rejected.has(second.recordIndex) ||
    !rejected.has(third.recordIndex)
  ) {
    return { track, rejected };
  }

  // An isolated first fix can distort the projection and block all later fixes.
  const offset = second.recordIndex;
  const retry = extractTrack(records.slice(offset));
  if (!retry) {
    return { track, rejected };
  }
  for (const point of retry.points) {
    point.recordIndex += offset;
  }
  const retried = speedGate(retry.points, cfg);
  retried.add(first.recordIndex);
  return retried.size < rejected.size
    ? { track: retry, rejected: retried }
    : { track, rejected };
}

export function cleanTrack(
  records: FitRecord[],
  cfg: PipelineConfig = DEFAULT_PIPELINE,
): CleanResult {
  const verdicts = new Map<number, Verdict>();
  const report = {
    totalRecords: records.length,
    withGps: 0,
    rejectedBy: {
      "speed-gate": 0 as number,
      hampel: 0 as number,
      kalman: 0 as number,
    },
    accepted: 0,
  };

  const initial = extractTrack(records);
  if (!initial) {
    return { verdicts, report };
  }
  report.withGps = initial.points.length;

  const { track, rejected: speedRejects } = gateTrack(
    records,
    initial,
    cfg.speedGate,
  );
  let active = track.points;
  const reject = (
    indexes: Set<number>,
    stage: "speed-gate" | "hampel" | "kalman",
  ): void => {
    for (const recordIndex of indexes) {
      verdicts.set(recordIndex, { status: "rejected", rejectedBy: stage });
    }
    report.rejectedBy[stage] = indexes.size;
    active = active.filter((p) => !indexes.has(p.recordIndex));
  };

  if (cfg.speedGate) {
    reject(speedRejects, "speed-gate");
  }
  if (cfg.hampel) {
    reject(hampel(active, cfg.hampel), "hampel");
  }

  if (cfg.kalman) {
    const { rejected, smoothed } = kalmanRts(active, cfg.kalman);
    reject(rejected, "kalman");
    for (const p of active) {
      const s = smoothed.get(p.recordIndex);
      verdicts.set(p.recordIndex, {
        status: "accepted",
        smoothed: s ? track.projection.toGeo(s.x, s.y) : undefined,
      });
    }
  } else {
    for (const p of active) {
      verdicts.set(p.recordIndex, { status: "accepted" });
    }
  }

  report.accepted = active.length;
  return { verdicts, report };
}
