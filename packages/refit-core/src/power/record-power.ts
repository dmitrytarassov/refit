import type { FitRecord } from "../track/fit-record.js";

function validWatts(watts?: number): number | undefined {
  return watts != null && Number.isFinite(watts) && watts >= 0
    ? watts
    : undefined;
}

export function* powerSamples(
  records: FitRecord[],
  estimates: Array<number | undefined>,
): Generator<{ t: number; p?: number }> {
  let sensor: number | undefined;
  let estimate: number | undefined;
  for (const [i, record] of records.entries()) {
    sensor = validWatts(record.power) ?? sensor;
    estimate = validWatts(estimates[i]) ?? estimate;
    const time = Number(record.timestamp);
    if (time !== Number(records[i + 1]?.timestamp)) {
      yield { t: time / 1000, p: sensor ?? estimate };
      sensor = undefined;
      estimate = undefined;
    }
  }
}
