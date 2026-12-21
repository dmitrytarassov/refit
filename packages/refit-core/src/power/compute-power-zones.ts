import { powerSamples } from "./record-power.js";
import { COGGAN_ZONE_UPPER_FRACTIONS } from "./zone-bounds.js";
import type { ZoneTime } from "./zone-time.js";

import type { FitRecord } from "../track/fit-record.js";
import { isSampleInterval } from "../track/is-sample-interval.js";

export function computePowerZones(
  records: FitRecord[],
  powers: Array<number | undefined>,
  ftp: number,
): ZoneTime[] {
  if (!Number.isFinite(ftp) || ftp <= 0) {
    return [];
  }
  const seconds = COGGAN_ZONE_UPPER_FRACTIONS.map(() => 0);
  let previous = NaN;
  let watts: number | undefined;
  for (const { t, p } of powerSamples(records, powers)) {
    const dt = t - previous;
    const power = watts;
    previous = t;
    watts = p;
    if (power == null || !isSampleInterval(dt)) {
      continue;
    }
    const zone = COGGAN_ZONE_UPPER_FRACTIONS.findIndex((f) => power <= f * ftp);
    seconds[zone] += dt;
  }
  const total = seconds.reduce((sum, s) => sum + s, 0);
  return seconds.map((s, i) => ({
    zone: `Z${i + 1}`,
    seconds: Math.round(s),
    fraction: total > 0 ? s / total : 0,
  }));
}
