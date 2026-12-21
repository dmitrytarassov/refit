import { deferCall } from "just-defer-call";
import { Scissors } from "lucide-react";
import { type ReactElement, useState } from "react";

import { TrimDialog } from "./TrimDialog";

import { useT } from "../../hooks/use-translation";
import type { Activity } from "../../types/activity";

export function TrimButton({
  activity,
  onTrim,
}: {
  activity: Activity;
  onTrim: (start: Date, end: Date) => Promise<void>;
}): ReactElement {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const first = activity.records.find((r) => r.timestamp)?.timestamp;
  const last = activity.records.findLast((r) => r.timestamp)?.timestamp;
  const canTrim =
    first != null &&
    last != null &&
    activity.records.some(
      (r) => r.timestamp && r.timestamp > first && r.timestamp < last,
    );
  return (
    <>
      <button
        type="button"
        className="file-header-card-secondary trim-button"
        title={t.dashboard.trim.title}
        aria-label={t.dashboard.trim.title}
        aria-haspopup="dialog"
        disabled={!canTrim}
        onClick={deferCall(setOpen, true)}
      >
        <Scissors size={16} aria-hidden="true" />
      </button>
      {open && (
        <TrimDialog
          activity={activity}
          onSave={onTrim}
          onClose={deferCall(setOpen, false)}
        />
      )}
    </>
  );
}
