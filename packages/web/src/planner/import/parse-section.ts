import { parseDurationRu } from "./parse-duration-ru";
import { parsePowerLine } from "./parse-power-line";

import type { CadenceRange } from "../../types/cadence-range";
import type { ParsedItem, ParsedStep } from "../../types/parsed-step";
import { parseCadenceRange } from "../parse-cadence-range";

const TIMES = /^([+-]?\d+(?:[.,]\d+)?)\s*[×xхX]$/u;

/**
 * Reads a section body line by line: a duration opens a step, a power line
 * sets its target, a bare number range sets its cadence, `N×` is a
 * multiplier, anything else is the current step's description.
 */
export function parseSection(
  lines: string[],
  defaultCadence?: CadenceRange,
): ParsedItem[] {
  const items: ParsedItem[] = [];
  let current: ParsedStep | null = null;
  for (const line of lines) {
    const times = TIMES.exec(line);
    if (times != null) {
      items.push({ kind: "times", times: Number(times[1]) });
      current = null;
      continue;
    }
    const seconds = parseDurationRu(line);
    if (seconds != null) {
      current = { seconds, watts: null, cadence: defaultCadence };
      items.push({ kind: "step", step: current });
      continue;
    }
    if (current == null) {
      continue;
    }
    const watts = parsePowerLine(line);
    if (watts !== undefined) {
      current.watts = watts ?? current.watts;
      continue;
    }
    const cadence = parseCadenceRange(line);
    if (cadence != null) {
      current.cadence = cadence;
    } else {
      current.note = current.note == null ? line : `${current.note} ${line}`;
    }
  }
  return items;
}
