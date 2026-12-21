import { isSampleInterval } from "../track/is-sample-interval.js";

function validSecond(t: number, p?: number): p is number {
  return Number.isFinite(t) && p != null && Number.isFinite(p) && p >= 0;
}

/** A FIT sample covers its second and any intervening seconds before the next record. */
export function* powerSegments(
  samples: Iterable<{ t: number; p?: number }>,
): Generator<number[]> {
  let segment: number[] = [];
  let previous = NaN;
  for (const { t, p } of samples) {
    const second = Math.round(t);
    const gap = second - previous;
    previous = second;
    if (segment.length) {
      if (gap === 0) {
        if (validSecond(t, p)) {
          segment[segment.length - 1] = p;
        }
        continue;
      }
      if (isSampleInterval(gap)) {
        const last = segment[segment.length - 1];
        for (let i = 1; i < gap; i++) {
          segment.push(last);
        }
      } else {
        yield segment;
        segment = [];
      }
    }
    if (validSecond(t, p)) {
      segment.push(p);
    } else if (segment.length) {
      yield segment;
      segment = [];
    }
  }
  if (segment.length) {
    yield segment;
  }
}
