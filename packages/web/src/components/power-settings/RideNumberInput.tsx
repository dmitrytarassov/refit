import type { ReactElement } from "react";

import { isRideInput } from "../../fit/is-ride-input";
import { RIDE_INPUT_LIMITS } from "../../fit/ride-input-limits";

interface RideNumberInputProps {
  field: keyof typeof RIDE_INPUT_LIMITS;
  value: number | null | undefined;
  label?: string;
  placeholder?: string;
  onChange: (value: number) => void;
  onClear?: () => void;
}

export function RideNumberInput({
  field,
  value,
  label,
  placeholder,
  onChange,
  onClear,
}: RideNumberInputProps): ReactElement {
  return (
    <input
      type="number"
      {...RIDE_INPUT_LIMITS[field]}
      key={value ?? ""}
      defaultValue={value ?? ""}
      aria-label={label}
      placeholder={placeholder}
      onBlur={(event) => {
        const input = event.currentTarget;
        const next = input.valueAsNumber;
        if (isRideInput(field, next) && next !== value) {
          onChange(next);
          return;
        }
        if (input.value === "" && !input.validity.badInput && value != null) {
          onClear?.();
        }
        input.value = String(value ?? "");
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
    />
  );
}
