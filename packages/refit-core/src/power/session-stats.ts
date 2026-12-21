import { powerSamples } from "./record-power.js";
import type { SessionPowerStats } from "./session-power-stats.js";
import { summarizePower } from "./summarize-power.js";

import type { FitRecord } from "../track/fit-record.js";

export function sessionPowerStats(
  records: FitRecord[],
  powers: Array<number | undefined>,
): SessionPowerStats | null {
  const stats = summarizePower(powerSamples(records, powers));
  if (!stats) {
    return null;
  }
  return {
    avgPower: Math.round(stats.avgPower),
    maxPower: stats.maxPower,
    ...(stats.normalizedPower != null
      ? { normalizedPower: Math.round(stats.normalizedPower) }
      : {}),
  };
}
