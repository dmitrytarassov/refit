import type { ReactElement } from "react";

import { useT } from "../../hooks/use-translation";
import { editDuration } from "../../planner/edit-step-values";

interface PlannerDurationFieldProps {
  seconds: number;
  onChange: (seconds: number) => void;
}

/** Minutes + seconds inputs; committed on blur / Enter, a zero total is ignored. */
export function PlannerDurationField({
  seconds,
  onChange,
}: PlannerDurationFieldProps): ReactElement {
  const { t } = useT();
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  const commit = (part: "min" | "sec", input: HTMLInputElement): void => {
    const next = editDuration(seconds, part, input.valueAsNumber);
    if (next !== seconds) {
      onChange(next);
    } else {
      input.value = String(part === "min" ? minutes : rest);
    }
  };

  return (
    <div className="planner-step-field">
      <span>{t.planner.duration}</span>
      <div className="planner-step-field-inputs">
        <label className="planner-step-unit">
          <input
            type="number"
            min={0}
            step={1}
            key={`min-${minutes}`}
            defaultValue={minutes}
            onBlur={(event) => commit("min", event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
          {t.planner.minutes}
        </label>
        <label className="planner-step-unit">
          <input
            type="number"
            min={0}
            max={59}
            step={1}
            key={`sec-${rest}`}
            defaultValue={rest}
            onBlur={(event) => commit("sec", event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
          {t.planner.seconds}
        </label>
      </div>
    </div>
  );
}
