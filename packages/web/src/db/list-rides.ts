import { buildRideRow } from "./build-ride-row";
import { idbRequest } from "./idb-request";
import { openRidesDb } from "./open-rides-db";
import { resolveRideSettings } from "./resolve-ride-settings";
import type { RideRow } from "./ride-row";

import { decodeActivity } from "../fit/decode-activity";

export async function summarizeRides(
  rows: RideRow[],
  signal?: AbortSignal,
): Promise<Array<Omit<RideRow, "file">>> {
  const summaries: Array<Omit<RideRow, "file">> = [];
  for (const { file, ...summary } of rows) {
    if (signal?.aborted) {
      break;
    }
    if (summary.timerSec == null) {
      // Older rows cache estimated power even when the file contains meter readings.
      try {
        const settings = await resolveRideSettings(summary.settings);
        const activity = await decodeActivity(file, summary.fileName, settings);
        const updated = buildRideRow(activity);
        summary.timerSec = updated.timerSec;
        summary.durationSec = updated.durationSec;
        summary.distanceM = updated.distanceM;
        summary.avgPower = updated.avgPower;
        summary.normalizedPower = updated.normalizedPower;
        summary.ftpWatts = updated.ftpWatts;
        summary.tss = updated.tss;
        summary.track = updated.track;
      } catch {
        // Keep the entry accessible without showing stale power statistics.
        summary.avgPower = undefined;
        summary.normalizedPower = undefined;
        summary.ftpWatts = undefined;
        summary.tss = undefined;
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    summaries.push(summary);
  }
  return summaries;
}

export async function listRides(
  signal?: AbortSignal,
): Promise<Array<Omit<RideRow, "file">>> {
  const db = await openRidesDb();
  const store = db.transaction("rides", "readonly").objectStore("rides");
  const rows = (await idbRequest(store.getAll())) as RideRow[];
  db.close();
  return summarizeRides(
    rows.sort((a, b) => b.createdAt - a.createdAt),
    signal,
  );
}
