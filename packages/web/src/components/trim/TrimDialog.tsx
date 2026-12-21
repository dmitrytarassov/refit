import { type ReactElement, useEffect, useRef, useState } from "react";

import { TrimChart } from "./TrimChart";

import { formatDuration } from "../../fit/format-metrics";
import { useT } from "../../hooks/use-translation";
import { useTrimProfile } from "../../hooks/use-trim-profile";
import type { Activity } from "../../types/activity";
import "./TrimDialog.css";

export function TrimDialog({
  activity,
  onSave,
  onClose,
}: {
  activity: Activity;
  onSave: (start: Date, end: Date) => Promise<void>;
  onClose: () => void;
}): ReactElement {
  const { t } = useT();
  const labels = t.dashboard.trim;
  const { times, points } = useTrimProfile(activity);
  const last = times.length - 1;
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(last);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const save = async (): Promise<void> => {
    setSaving(true);
    setFailed(false);
    try {
      await onSave(new Date(times[start]), new Date(times[end]));
      onClose();
    } catch {
      setSaving(false);
      setFailed(true);
    }
  };
  const duration = (times[last] - times[0]) / 1000;
  const from = (times[start] - times[0]) / 1000;
  const to = (times[end] - times[0]) / 1000;
  const trimStart = formatDuration(from);
  const trimEnd = formatDuration(duration - to);
  return (
    <dialog
      className="trim-dialog"
      ref={dialog}
      aria-labelledby="trim-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) {
          onClose();
        }
      }}
    >
      <h2 id="trim-title">{labels.title}</h2>
      <p className="trim-total">
        {labels.total}
        <span>
          {formatDuration(duration)} <span aria-hidden="true">→</span>{" "}
          <strong>{formatDuration(to - from)}</strong>
        </span>
      </p>
      <TrimChart points={points} duration={duration} from={from} to={to} />
      <label>
        {labels.start}
        <span>{trimStart}</span>
        <input
          type="range"
          min={0}
          max={last}
          value={start}
          aria-label={labels.start}
          aria-valuetext={trimStart}
          disabled={saving}
          onChange={(event) =>
            setStart(Math.min(end - 1, event.target.valueAsNumber))
          }
        />
      </label>
      <label>
        {labels.end}
        <span>{trimEnd}</span>
        <input
          type="range"
          min={0}
          max={last}
          value={end}
          aria-label={labels.end}
          aria-valuetext={trimEnd}
          disabled={saving}
          onChange={(event) =>
            setEnd(Math.max(start + 1, event.target.valueAsNumber))
          }
        />
      </label>
      {failed && <p role="alert">{labels.error}</p>}
      <footer>
        <button
          type="button"
          className="file-header-card-secondary"
          disabled={saving}
          onClick={onClose}
        >
          {labels.cancel}
        </button>
        <button
          type="button"
          className="file-header-card-primary"
          disabled={saving || (start === 0 && end === last)}
          onClick={save}
        >
          {labels.save}
        </button>
      </footer>
    </dialog>
  );
}
