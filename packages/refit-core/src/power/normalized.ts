import { summarizePower } from "./summarize-power.js";

export function normalizedPowerW(
  samples: Array<{ t: number; p: number }>,
): number | null {
  return summarizePower(samples)?.normalizedPower ?? null;
}
