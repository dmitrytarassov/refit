import { powerSegments } from "./power-segments.js";
import type { SessionPowerStats } from "./session-power-stats.js";

export function summarizePower(
  samples: Iterable<{ t: number; p?: number }>,
): SessionPowerStats | null {
  const windowSec = 30;
  let sum = 0;
  let count = 0;
  let maxPower = 0;
  let fourthPowerSum = 0;
  let windows = 0;
  for (const segment of powerSegments(samples)) {
    let rolling = 0;
    for (let i = 0; i < segment.length; i++) {
      const watts = segment[i];
      sum += watts;
      count++;
      maxPower = Math.max(maxPower, watts);
      rolling += watts;
      if (i >= windowSec) {
        rolling -= segment[i - windowSec];
      }
      if (i + 1 >= windowSec) {
        fourthPowerSum += (rolling / windowSec) ** 4;
        windows++;
      }
    }
  }
  return count
    ? {
        avgPower: sum / count,
        maxPower,
        normalizedPower: windows
          ? (fourthPowerSum / windows) ** 0.25
          : undefined,
      }
    : null;
}
