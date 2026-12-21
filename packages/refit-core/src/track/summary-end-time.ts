export function summaryEndTime(summary: {
  startTime?: Date;
  timestamp?: Date;
  totalElapsedTime?: number;
}): number | undefined {
  const start = summary.startTime?.getTime();
  const end = summary.timestamp?.getTime();
  const elapsed = summary.totalElapsedTime;
  if (
    start != null &&
    (end == null || end <= start) &&
    elapsed != null &&
    elapsed > 0
  ) {
    return start + elapsed * 1000;
  }
  return end;
}
