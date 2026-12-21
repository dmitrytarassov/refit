import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useT } from "./use-translation";

import { buildRideRow } from "../db/build-ride-row";
import { deleteRide } from "../db/delete-ride";
import { findRideByFileName } from "../db/find-ride-by-file-name";
import { getRide } from "../db/get-ride";
import { resolveRideSettings } from "../db/resolve-ride-settings";
import { saveLastSettings } from "../db/save-last-settings";
import { saveRide } from "../db/save-ride";
import { saveRideTitle } from "../db/save-ride-title";
import { updateRide } from "../db/update-ride";
import { computeRidePower } from "../fit/compute-ride-power";
import { decodeActivity } from "../fit/decode-activity";
import { decodeUploadedRide } from "../fit/decode-uploaded-ride";
import type { Activity } from "../types/activity";
import type { ProcessingState } from "../types/processing-state";
import type { RideSettings } from "../types/ride-settings";

export function useFitProcessing(): {
  state: ProcessingState;
  processFile: (file: File) => void;
  processUrl: (url: string, fileName: string) => void;
  updateSettings: (settings: RideSettings) => void;
  trimRide: (start: Date, end: Date) => Promise<void>;
  updateTitle: (title: string) => void;
  reset: () => void;
  discard: () => void;
} {
  const { t } = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const recordParam = searchParams.get("record");
  const loadedRecordRef = useRef<string | null>(null);
  const [state, setState] = useState<ProcessingState>(() =>
    recordParam != null
      ? { status: "processing", fileName: `#${recordParam}` }
      : { status: "idle" },
  );

  const processFile = (file: File): void => {
    setState({ status: "processing", fileName: file.name });
    file
      .arrayBuffer()
      .then(async (buffer) => {
        const existing = await findRideByFileName(file.name);
        const settings = await resolveRideSettings(existing?.settings);
        const decoded = await decodeUploadedRide(
          buffer,
          file.name,
          settings,
          existing?.file,
        );
        const activity: Activity = { ...decoded, title: existing?.title };
        const id = existing?.id ?? (await saveRide(buildRideRow(activity)));
        if (existing && activity.file !== existing.file) {
          await updateRide({ ...buildRideRow(activity), id });
        }
        loadedRecordRef.current = String(id);
        setSearchParams({ record: String(id) }, { replace: true });
        setState({ status: "ready", activity });
      })
      .catch((error: unknown) => {
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      });
  };

  const processUrl = (url: string, fileName: string): void => {
    setState({ status: "processing", fileName });
    fetch(url)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(t.errors.httpLoad(fileName, response.status));
        }
        const buffer = await response.arrayBuffer();
        const settings = await resolveRideSettings();
        setState({
          status: "ready",
          activity: await decodeActivity(buffer, fileName, settings),
        });
      })
      .catch((error: unknown) => {
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      });
  };

  const reset = (): void => {
    loadedRecordRef.current = null;
    setState({ status: "idle" });
    if (recordParam != null) {
      setSearchParams({}, { replace: true });
    }
  };

  const discard = (): void => {
    const id = loadedRecordRef.current;
    if (id != null) {
      void deleteRide(Number(id));
    }
    reset();
  };

  const updateSettings = (settings: RideSettings): void => {
    if (state.status !== "ready") {
      return;
    }
    const { activity } = state;
    const next: Activity = {
      ...activity,
      ...computeRidePower(activity.records, settings),
      settings,
    };
    setState({ status: "ready", activity: next });
    void saveLastSettings({ cda: settings.cda, crr: settings.crr });
    const id = loadedRecordRef.current;
    if (id == null) {
      return;
    }
    void updateRide({ ...buildRideRow(next), id: Number(id) });
  };

  const trimRide = async (start: Date, end: Date): Promise<void> => {
    if (state.status !== "ready") {
      return;
    }
    const { activity } = state;
    const id = loadedRecordRef.current;
    const { trimFit, encodeFit } = await import("refit-core/fit");
    const file = new Uint8Array(
      encodeFit(trimFit(activity.fit.ordered, start, end)),
    ).buffer;
    const decoded = await decodeActivity(
      file,
      activity.fileName,
      activity.settings,
    );
    const next = { ...decoded, title: activity.title };
    if (id != null) {
      await updateRide({ ...buildRideRow(next), id: Number(id) });
    }
    setState((current) =>
      current === state ? { status: "ready", activity: next } : current,
    );
  };

  const updateTitle = (title: string): void => {
    if (state.status !== "ready") {
      return;
    }
    const trimmed = title.trim();
    setState({
      status: "ready",
      activity: {
        ...state.activity,
        title: trimmed === "" ? undefined : trimmed,
      },
    });
    const id = loadedRecordRef.current;
    if (id != null) {
      void saveRideTitle(Number(id), trimmed);
    }
  };

  useEffect(() => {
    if (recordParam == null) {
      if (loadedRecordRef.current != null) {
        loadedRecordRef.current = null;
        setState({ status: "idle" });
      }
      return;
    }
    if (recordParam === loadedRecordRef.current) {
      return;
    }
    loadedRecordRef.current = recordParam;
    setState({ status: "processing", fileName: `#${recordParam}` });
    getRide(Number(recordParam))
      .then(async (row) => {
        if (row == null) {
          setState({
            status: "error",
            message: t.errors.rideNotFound(recordParam),
          });
          return;
        }
        const settings = await resolveRideSettings(row.settings);
        const decoded = await decodeActivity(row.file, row.fileName, settings);
        setState({
          status: "ready",
          activity: { ...decoded, title: row.title },
        });
      })
      .catch((error: unknown) => {
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      });
  }, [recordParam]);

  return {
    state,
    processFile,
    processUrl,
    updateSettings,
    trimRide,
    updateTitle,
    reset,
    discard,
  };
}
