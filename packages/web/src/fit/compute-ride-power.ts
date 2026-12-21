import {
  estimatePowerProfile,
  type FitRecord,
  powerCurve,
  sessionPowerStats,
} from "refit-core";

import { POWER_DEFAULTS } from "./power-defaults";

import type { Activity } from "../types/activity";
import type { RideSettings } from "../types/ride-settings";

export function computeRidePower(
  records: FitRecord[],
  settings: RideSettings,
): Pick<Activity, "powers" | "speeds" | "grades" | "powerStats" | "curve"> {
  const profile = estimatePowerProfile(records, {
    mass: settings.mass ?? POWER_DEFAULTS.mass,
    cda: settings.cda,
    crr: settings.crr,
  });
  return {
    ...profile,
    powerStats: sessionPowerStats(records, profile.powers),
    curve: powerCurve(records, profile.powers),
  };
}
