import type { CurvePoint } from "refit-core";

import type { Activity } from "../types/activity";

export function usePowerCurve(activity: Activity): CurvePoint[] {
  return activity.curve;
}
