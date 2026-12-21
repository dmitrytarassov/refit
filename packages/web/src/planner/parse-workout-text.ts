import { parseSection } from "./import/parse-section";
import { sectionBlocks } from "./import/section-blocks";
import { splitSections } from "./import/split-sections";
import { parseCadenceRange } from "./parse-cadence-range";
import { PLANNER_FTP, REPEAT_COUNT } from "./planner-limits";

import type { ParsedItem } from "../types/parsed-step";
import type { WorkoutBlock } from "../types/repeat-block";

function validItem(
  item: ParsedItem,
  index: number,
  items: ParsedItem[],
): boolean {
  if (item.kind === "times") {
    return (
      Number.isInteger(item.times) &&
      item.times >= REPEAT_COUNT.min &&
      item.times <= REPEAT_COUNT.max &&
      items[index + 1]?.kind === "step"
    );
  }
  const { seconds, watts } = item.step;
  return (
    Number.isSafeInteger(seconds) &&
    seconds > 0 &&
    (watts == null || Number.isSafeInteger(watts))
  );
}

/** The parser rejects the entire import if a section contains an invalid step or repetition count. */
export function parseWorkoutText(
  text: string,
  ftp: number,
): WorkoutBlock[] | null {
  if (
    !Number.isInteger(ftp) ||
    ftp < PLANNER_FTP.min ||
    ftp > PLANNER_FTP.max
  ) {
    return null;
  }
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.replace(/\*\*([^*]+)\*\*/gu, "$1").trim())
    .filter((line) => line.length > 0);
  const { preamble, sections } = splitSections(lines);
  if (sections.length === 0) {
    return null;
  }
  const header = /^Каденс по умолчанию\s*·\s*(.+?)\s*об\/мин$/imu.exec(
    preamble.join("\n"),
  );
  const defaultCadence =
    header == null ? undefined : parseCadenceRange(header[1]);
  const parsed = sections.map((section) =>
    parseSection(section, defaultCadence),
  );
  return parsed.every((items) => items.every(validItem))
    ? parsed.flatMap((items) => sectionBlocks(items, ftp))
    : null;
}
