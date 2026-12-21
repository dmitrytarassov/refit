export function formatSpeed(
  distanceM: number,
  durationSec: number,
  unit = "km/h",
): string {
  if (durationSec <= 0 || distanceM <= 0) {
    return "—";
  }
  return `${(Math.round((distanceM / durationSec) * 36) / 10).toFixed(1)} ${unit}`;
}
