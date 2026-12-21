import type { CadenceRange } from "../types/cadence-range";

export function parseCadenceRange(text: string): CadenceRange | undefined {
  const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/u.exec(text.trim());
  if (match == null) {
    return undefined;
  }
  const min = Number(match[1]);
  const max = Number(match[2] ?? match[1]);
  return Number.isSafeInteger(max) && min <= max ? { min, max } : undefined;
}
