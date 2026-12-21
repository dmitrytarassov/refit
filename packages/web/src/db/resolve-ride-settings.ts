import { getLastSettings } from "./get-last-settings";
import { getMassSettings } from "./get-mass-settings";
import { isValidMass } from "./is-valid-mass";

import type { RideSettings } from "../types/ride-settings";

export async function resolveRideSettings(
  stored?: RideSettings,
): Promise<RideSettings> {
  const base = stored ?? (await getLastSettings());
  if (isValidMass(base.mass)) {
    return base;
  }
  const mass = await getMassSettings();
  return { ...base, mass: mass ?? undefined };
}
