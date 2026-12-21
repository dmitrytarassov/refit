import type { OrderedMesg } from "./ordered-mesg.js";
import { summaryStartTime } from "./summary-start-time.js";

import { summaryEndTime } from "../track/summary-end-time.js";

export function* summaryIntervals(
  ordered: OrderedMesg[],
  kind: number,
  records: OrderedMesg["mesg"][],
  until = Infinity,
): Generator<{
  entry: OrderedMesg;
  start: number;
  end: number;
  samples: OrderedMesg["mesg"][];
}> {
  const summaries = ordered
    .filter(({ mesgNum }) => mesgNum === kind)
    .map((entry) => ({
      entry,
      start: summaryStartTime(entry.mesg)?.getTime() ?? -Infinity,
      end: summaryEndTime(entry.mesg) ?? Infinity,
    }))
    .sort((a, b) => a.start - b.start);
  let cursor = 0;
  for (const [i, summary] of summaries.entries()) {
    const next = summaries[i + 1]?.start ?? Infinity;
    const samples: OrderedMesg["mesg"][] = [];
    // The next interval owns the shared sample if the trim keeps that interval.
    while (cursor < records.length) {
      const record = records[cursor];
      const time = +record.timestamp;
      if (time > summary.end || (next < until && time >= next)) {
        break;
      }
      if (time >= summary.start) {
        samples.push(record);
      }
      cursor++;
    }
    yield { ...summary, samples };
  }
}
