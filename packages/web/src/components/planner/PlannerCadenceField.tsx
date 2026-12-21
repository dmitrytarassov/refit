import type { ReactElement } from "react";

import { useT } from "../../hooks/use-translation";
import { parseCadenceRange } from "../../planner/parse-cadence-range";
import type { CadenceRange } from "../../types/cadence-range";

interface PlannerCadenceFieldProps {
  cadence?: CadenceRange;
  onChange: (cadence?: CadenceRange) => void;
}

export function PlannerCadenceField({
  cadence,
  onChange,
}: PlannerCadenceFieldProps): ReactElement {
  const { t } = useT();
  let value = "";
  if (cadence != null) {
    value =
      cadence.min === cadence.max
        ? String(cadence.min)
        : `${cadence.min}–${cadence.max}`;
  }
  return (
    <label className="planner-step-field">
      <span>{t.planner.cadence}</span>
      <input
        key={value}
        type="text"
        size={12}
        defaultValue={value}
        onBlur={(event) => {
          const input = event.currentTarget;
          const next = parseCadenceRange(input.value);
          if (input.value.trim() !== "" && next == null) {
            input.value = value;
          } else if (next?.min !== cadence?.min || next?.max !== cadence?.max) {
            onChange(next);
          } else {
            input.value = value;
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
      />
    </label>
  );
}
