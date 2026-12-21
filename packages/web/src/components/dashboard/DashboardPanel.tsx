import "./DashboardPanel.css";
import type { ReactElement } from "react";
import { Suspense, lazy } from "react";

import { EmptyState } from "./EmptyState";

import { useT } from "../../hooks/use-translation";
import type { ProcessingState } from "../../types/processing-state";
import type { RideSettings } from "../../types/ride-settings";

const ActivityDashboard = lazy(() =>
  import("./ActivityDashboard").then((m) => ({ default: m.ActivityDashboard })),
);

export function DashboardPanel({
  state,
  onSettingsChange,
  onTrim,
  onTitleChange,
  onLoadExample,
  onReset,
  onDiscard,
}: {
  state: ProcessingState;
  onSettingsChange: (settings: RideSettings) => void;
  onTrim: (start: Date, end: Date) => Promise<void>;
  onTitleChange: (title: string) => void;
  onLoadExample: (url: string, fileName: string) => void;
  onReset: () => void;
  onDiscard: () => void;
}): ReactElement {
  const { t } = useT();
  if (state.status === "idle") {
    return <EmptyState onLoadExample={onLoadExample} />;
  }
  if (state.status === "processing") {
    return (
      <p className="dashboard-processing">
        {t.dashboard.processing(state.fileName)}
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <p className="dashboard-error" role="alert">
        {state.message}
      </p>
    );
  }

  return (
    <Suspense
      fallback={
        <p className="dashboard-processing">{t.dashboard.loadingDashboard}</p>
      }
    >
      <ActivityDashboard
        activity={state.activity}
        onSettingsChange={onSettingsChange}
        onTrim={onTrim}
        onTitleChange={onTitleChange}
        onReset={onReset}
        onDiscard={onDiscard}
      />
    </Suspense>
  );
}
