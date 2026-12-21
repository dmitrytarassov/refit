import { useMemo } from "react";
import { summaryEndTime } from "refit-core";

import { downsamplePoints } from "../fit/downsample-points";
import type { Activity } from "../types/activity";
import type { TrimPoint } from "../types/trim-point";

export function useTrimProfile({ records, powers, grades, fit }: Activity): {
  times: number[];
  points: TrimPoint[];
} {
  return useMemo(() => {
    const times: number[] = [];
    const points: TrimPoint[] = [];
    const sessions = fit.messages.sessionMesgs;
    const firstRecord =
      records.find((r) => r.timestamp)?.timestamp?.getTime() ?? 0;
    const from = Math.min(
      firstRecord,
      sessions?.[0]?.startTime?.getTime() ?? firstRecord,
    );
    for (const [i, record] of records.entries()) {
      if (!record.timestamp) {
        continue;
      }
      const time = record.timestamp.getTime();
      if (times.at(-1) !== time) {
        times.push(time);
      }
      const speed = record.enhancedSpeed ?? record.speed;
      points.push({
        t: (time - from) / 1000,
        grade: grades[i],
        power: record.power ?? powers[i],
        speed: speed == null ? undefined : Math.round(speed * 36) / 10,
      });
    }
    const last = times.length - 1;
    times[0] = from;
    const lastSession = sessions?.at(-1);
    times[last] = Math.max(
      times[last],
      (lastSession && summaryEndTime(lastSession)) ?? times[last],
    );
    return { times, points: downsamplePoints(points, 800) };
  }, [records, powers, grades, fit]);
}
