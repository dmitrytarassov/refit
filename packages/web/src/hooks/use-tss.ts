import { computeTss } from "refit-core";

import { useFTP } from "./use-ftp";

import type { Activity } from "../types/activity";

export function useTSS(activity: Activity): number | null {
  const ftp = useFTP(activity);
  const np = activity.powerStats?.normalizedPower;
  if (ftp == null || np == null) {
    return null;
  }

  return computeTss(activity.totals.timerSec, np, ftp.watts);
}
