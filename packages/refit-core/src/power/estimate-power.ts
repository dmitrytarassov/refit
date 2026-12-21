import { estimatePowerProfile } from "./estimate-power-profile.js";
import type { PowerConfig } from "./power-config.js";

import type { FitRecord } from "../track/fit-record.js";

/**
 * Estimated power per record, aligned with the input array.
 * `undefined` — no speed data to estimate from; `0` — coasting (zero cadence),
 * standing still, or negative demand (descent/braking).
 */
export function estimatePower(
  records: FitRecord[],
  cfg: PowerConfig,
): Array<number | undefined> {
  return estimatePowerProfile(records, cfg).powers;
}
