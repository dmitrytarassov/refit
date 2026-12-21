import { useT } from "./use-translation";

import type { Activity } from "../types/activity";

export function useGpsQuality(report: Activity["report"]): {
  title: string;
  detail: string;
  clean: boolean;
  highRejectionRate: boolean;
  percent: number | undefined;
} {
  const { quality } = useT().t.charts;
  const { withGps, accepted, rejectedBy } = report;
  if (withGps === 0) {
    return {
      title: quality.noGps,
      detail: quality.noGpsDetail,
      clean: false,
      highRejectionRate: false,
      percent: undefined,
    };
  }
  const { "speed-gate": gate, hampel, kalman } = rejectedBy;
  const rejected = gate + hampel + kalman;
  const clean = rejected === 0;
  return {
    title: clean ? quality.trackClean : quality.outliersRemoved(rejected),
    detail: clean
      ? quality.noOutliers
      : quality.outliersDetail(gate, hampel, kalman),
    clean,
    highRejectionRate: rejected / withGps >= 0.02,
    percent: Math.round((100 * accepted) / withGps),
  };
}
