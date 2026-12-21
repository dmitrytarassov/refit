export function acceleration(
  filtered: Array<number | undefined>,
  times: number[],
  j: number,
): number {
  const speed = filtered[j] ?? 0;
  const prev = filtered[j - 1] == null ? j : j - 1;
  const next = filtered[j + 1] == null ? j : j + 1;
  const dtSec = times[next] - times[prev];
  const accel =
    dtSec > 0
      ? ((filtered[next] ?? speed) - (filtered[prev] ?? speed)) / dtSec
      : 0;
  return Math.max(-3, Math.min(3, accel));
}
