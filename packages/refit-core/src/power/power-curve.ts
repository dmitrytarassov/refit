import { CURVE_DURATIONS_SEC } from "./curve-durations.js";
import type { CurvePoint } from "./curve-point.js";
import { powerSegments } from "./power-segments.js";
import { powerSamples } from "./record-power.js";

import type { FitRecord } from "../track/fit-record.js";

export function powerCurve(
  records: FitRecord[],
  powers: Array<number | undefined>,
): CurvePoint[] {
  const samples = powerSamples(records, powers);
  const best: number[] = [];
  for (const segment of powerSegments(samples)) {
    const prefix = new Float64Array(segment.length + 1);
    for (let i = 0; i < segment.length; i++) {
      prefix[i + 1] = prefix[i] + segment[i];
    }
    for (const [index, duration] of CURVE_DURATIONS_SEC.entries()) {
      if (duration > segment.length) {
        break;
      }
      let peak = best[index] ?? 0;
      for (let end = duration; end <= segment.length; end++) {
        peak = Math.max(peak, prefix[end] - prefix[end - duration]);
      }
      best[index] = peak;
    }
  }
  return best.map((sum, i) => ({
    durationSec: CURVE_DURATIONS_SEC[i],
    watts: Math.round(sum / CURVE_DURATIONS_SEC[i]),
  }));
}
