import { cleanTrack, type FitRecord } from "refit-core";

import { computeRidePower } from "./compute-ride-power";

import type { Activity } from "../types/activity";
import type { RideSettings } from "../types/ride-settings";

/** The whole pipeline for one file: decode → clean → power → stats. */
export async function decodeActivity(
  buffer: ArrayBuffer,
  fileName: string,
  settings: RideSettings,
): Promise<Activity> {
  const { decodeFit, rideTotals } = await import("refit-core/fit");
  const fit = decodeFit(new Uint8Array(buffer));
  const records: FitRecord[] = fit.messages.recordMesgs ?? [];
  const { verdicts, report } = cleanTrack(records);
  return {
    fileName,
    file: buffer,
    fit,
    records,
    verdicts,
    report,
    totals: rideTotals(fit),
    ...computeRidePower(records, settings),
    settings,
  };
}
