import type { OrderedMesg } from "./ordered-mesg.js";

export function summaryStartTime(
  summary: OrderedMesg["mesg"],
): Date | undefined {
  if (summary.startTime instanceof Date) {
    return summary.startTime;
  }
  if (summary.timestamp instanceof Date && summary.totalElapsedTime > 0) {
    return new Date(+summary.timestamp - 1000 * summary.totalElapsedTime);
  }
  return undefined;
}
