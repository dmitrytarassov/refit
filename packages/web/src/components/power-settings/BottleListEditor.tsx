import "./BottleListEditor.css";
import { deferCall } from "just-defer-call";
import { Plus, X } from "lucide-react";
import type { ReactElement } from "react";

import { RideNumberInput } from "./RideNumberInput";

import { useT } from "../../hooks/use-translation";

interface BottleListEditorProps {
  bottles: number[];
  onChange: (bottles: number[]) => void;
}

export function BottleListEditor({
  bottles,
  onChange,
}: BottleListEditorProps): ReactElement {
  const { t } = useT();
  const removeAt = (index: number): void => {
    onChange(bottles.filter((_, i) => i !== index));
  };

  const add = (): void => {
    onChange([...bottles, 500]);
  };

  const commit = (index: number, value: number): void => {
    onChange(bottles.map((ml, i) => (i === index ? value : ml)));
  };

  return (
    <div className="bottle-list">
      {bottles.map((ml, index) => (
        <span className="bottle-list-item" key={`${index}-${ml}`}>
          <RideNumberInput
            field="bottleMl"
            value={ml}
            label={t.powerSettings.bottleVolume(index + 1)}
            onChange={(value) => commit(index, value)}
          />
          <span className="bottle-list-unit">{t.common.units.ml}</span>
          <button
            type="button"
            className="bottle-list-remove"
            aria-label={t.powerSettings.removeBottle(index + 1)}
            onClick={deferCall(removeAt, index)}
          >
            <X size={13} aria-hidden="true" />
          </button>
        </span>
      ))}
      <button type="button" className="bottle-list-add" onClick={add}>
        <Plus size={13} aria-hidden="true" /> {t.powerSettings.addBottle}
      </button>
    </div>
  );
}
