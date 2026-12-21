export function editPowerTarget(
  fraction: number,
  scale: number,
  value: number,
): number {
  if (
    !Number.isSafeInteger(value) ||
    value <= 0 ||
    !Number.isFinite(scale) ||
    scale <= 0
  ) {
    return fraction;
  }
  return value === Math.round(fraction * scale) ? fraction : value / scale;
}

export function editDuration(
  seconds: number,
  part: "min" | "sec",
  value: number,
): number {
  if (
    !Number.isSafeInteger(value) ||
    value < 0 ||
    (part === "sec" && value > 59)
  ) {
    return seconds;
  }
  const next =
    part === "min"
      ? value * 60 + (seconds % 60)
      : Math.floor(seconds / 60) * 60 + value;
  return Number.isSafeInteger(next) && next > 0 ? next : seconds;
}
