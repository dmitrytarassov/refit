import { Profile } from "@garmin/fitsdk";

import type { OrderedMesg } from "./ordered-mesg.js";
import { summaryIntervals } from "./summary-intervals.js";

import type { SessionPowerStats } from "../power/session-power-stats.js";
import { sessionPowerStats } from "../power/session-stats.js";

function writeStats(mesg: OrderedMesg["mesg"], stats: SessionPowerStats): void {
  delete mesg.normalizedPower;
  Object.assign(mesg, stats);
}

export function updatePowerSummaries(
  ordered: OrderedMesg[],
  powers: Array<number | undefined> | null,
  stats: SessionPowerStats | null,
): void {
  const nums = Profile.MesgNum;
  if (!powers) {
    for (const { mesg, mesgNum } of ordered) {
      if (mesgNum === nums.SESSION && stats) {
        writeStats(mesg, stats);
      }
    }
    return;
  }
  const records = ordered
    .filter(({ mesgNum }) => mesgNum === nums.RECORD)
    .map(({ mesg }) => mesg);
  const updated = new Set(records.filter((_, i) => powers[i] != null));
  records.sort((a, b) => +a.timestamp - +b.timestamp);
  for (const kind of [nums.LAP, nums.SESSION]) {
    for (const { entry, samples } of summaryIntervals(ordered, kind, records)) {
      if (!samples.some((record) => updated.has(record))) {
        continue;
      }
      const local = sessionPowerStats(samples, []);
      if (local) {
        writeStats(entry.mesg, local);
      }
    }
  }
}
