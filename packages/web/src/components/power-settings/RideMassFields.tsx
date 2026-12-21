import "./RideMassFields.css";
import type { ReactElement } from "react";
import { DEFAULT_GEAR_KG } from "refit-core";

import { RideNumberInput } from "./RideNumberInput";

import { POWER_DEFAULTS } from "../../fit/power-defaults";
import { MASS_FIELDS } from "../../fit/ride-input-limits";
import { useT } from "../../hooks/use-translation";
import type { RideSettings } from "../../types/ride-settings";
import { HelpTip } from "../common/ui/HelpTip";

interface RideMassFieldsProps {
  settings: RideSettings;
  onChange: (settings: RideSettings) => void;
}

export function RideMassFields({
  settings,
  onChange,
}: RideMassFieldsProps): ReactElement {
  const { t } = useT();
  const mass = settings.mass ?? POWER_DEFAULTS.mass;
  const gearKg = mass.gearKg ?? DEFAULT_GEAR_KG;

  return (
    <div className="ride-mass-fields">
      {MASS_FIELDS.map((key) => (
        <label key={key}>
          <span>
            {t.settings.weight[key]}
            {key === "gearKg" && <HelpTip text={t.metricHelp.gear} />}
          </span>
          <RideNumberInput
            field={key}
            value={key === "gearKg" ? gearKg : mass[key]}
            onChange={(value) =>
              onChange({ ...settings, mass: { ...mass, [key]: value } })
            }
          />
        </label>
      ))}
    </div>
  );
}
