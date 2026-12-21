import type { MassConfig } from "refit-core";

import { isRideInput } from "../fit/is-ride-input";

export function isValidMass(value: unknown): value is MassConfig {
  if (value == null || typeof value !== "object") {
    return false;
  }
  const { riderKg, bikeKg, gearKg, bottlesMl } = value as Partial<MassConfig>;
  return (
    isRideInput("riderKg", riderKg) &&
    isRideInput("bikeKg", bikeKg) &&
    (gearKg === undefined || isRideInput("gearKg", gearKg)) &&
    (bottlesMl === undefined ||
      (Array.isArray(bottlesMl) &&
        bottlesMl.every((ml) => isRideInput("bottleMl", ml))))
  );
}
