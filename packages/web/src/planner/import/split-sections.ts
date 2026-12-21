function headerLength(lines: string[], i: number): number {
  if (/^ВРЕМЯ\s*МОЩНОСТЬ\s*КАДЕНС/u.test(lines[i])) {
    return 1;
  }
  if (
    lines[i] === "ВРЕМЯ" &&
    lines[i + 1] === "МОЩНОСТЬ" &&
    lines[i + 2]?.startsWith("КАДЕНС")
  ) {
    return 3;
  }
  return 0;
}

/**
 * Splits the non-empty lines of a pasted workout into section bodies: the
 * lines after each ВРЕМЯ / МОЩНОСТЬ / КАДЕНС header, up to the next
 * section's name and duration (the two lines before its header).
 */
export function splitSections(lines: string[]): {
  preamble: string[];
  sections: string[][];
} {
  const headers = lines.flatMap((_, start) => {
    const length = headerLength(lines, start);
    return length > 0 ? [{ start, length }] : [];
  });
  const sections = headers.map(({ start, length }, n) => {
    const next = headers[n + 1];
    const end = next?.start ?? lines.length;
    if (next != null && /^\d+:\d{2}(?::\d{2})?$/u.test(lines[end - 1])) {
      return lines.slice(start + length, end - 2);
    }
    return lines.slice(start + length, end);
  });
  return { preamble: lines.slice(0, headers[0]?.start), sections };
}
