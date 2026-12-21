import type { ReactElement } from "react";

import { useT } from "../../hooks/use-translation";
import { editPowerTarget } from "../../planner/edit-step-values";

interface PlannerPowerFieldProps {
  label: string;
  /** Target as a fraction of FTP. */
  fraction: number;
  ftp: number;
  onChange: (fraction: number) => void;
}

/** One target as % FTP and as watts — two inputs bound to the same fraction, committed on blur / Enter. */
export function PlannerPowerField({
  label,
  fraction,
  ftp,
  onChange,
}: PlannerPowerFieldProps): ReactElement {
  const { t } = useT();
  const percent = Math.round(fraction * 100);
  const watts = Math.round(fraction * ftp);

  const commit = (scale: number, input: HTMLInputElement): void => {
    const next = editPowerTarget(fraction, scale, input.valueAsNumber);
    if (next !== fraction) {
      onChange(next);
    } else {
      input.value = String(Math.round(fraction * scale));
    }
  };

  return (
    <div className="planner-step-field">
      <span>{label}</span>
      <div className="planner-step-field-inputs">
        <label className="planner-step-unit">
          <input
            type="number"
            min={1}
            step={1}
            key={`percent-${percent}`}
            defaultValue={percent}
            onBlur={(event) => commit(100, event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
          {t.planner.percentFtp}
        </label>
        <label className="planner-step-unit">
          <input
            type="number"
            min={1}
            step={1}
            key={`watts-${watts}`}
            defaultValue={watts}
            onBlur={(event) => commit(ftp, event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
          {t.planner.watts}
        </label>
      </div>
    </div>
  );
}
