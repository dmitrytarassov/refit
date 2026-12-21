import type { Activity } from "../types/activity";
import type { DownloadOptions } from "../types/download-options";

export async function buildDownloadFile(
  activity: Activity,
  { coordinates, power }: DownloadOptions,
): Promise<ArrayBuffer> {
  if (!coordinates && !power) {
    return activity.file;
  }
  const { applyEnhancements, encodeFit } = await import("refit-core/fit");
  const ordered = structuredClone(activity.fit.ordered);
  applyEnhancements(ordered, {
    verdicts: coordinates ? activity.verdicts : new Map(),
    smooth: false,
    powers: power ? activity.powers : null,
    powerStats: null,
  });
  return new Uint8Array(encodeFit(ordered)).buffer;
}
