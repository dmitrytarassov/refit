import { RIDE_INPUT_LIMITS } from "./ride-input-limits";

export function isRideInput(
  field: keyof typeof RIDE_INPUT_LIMITS,
  value: unknown,
): value is number {
  const { min, max } = RIDE_INPUT_LIMITS[field];
  return typeof value === "number" && value >= min && value <= max;
}
