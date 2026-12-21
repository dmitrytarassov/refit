import type { MassConfig } from "refit-core";

import { POWER_DEFAULTS } from "../../fit/power-defaults";
import type { MASS_FIELDS } from "../../fit/ride-input-limits";

export function nextMass(
  mass: MassConfig | null,
  key: (typeof MASS_FIELDS)[number],
  value: number | null,
): MassConfig {
  return {
    ...POWER_DEFAULTS.mass,
    ...mass,
    [key]: value ?? POWER_DEFAULTS.mass[key],
  };
}
