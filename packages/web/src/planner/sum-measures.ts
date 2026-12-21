/** Kahan summation retains small contributions when the running total grows. */
export function sumMeasures<T>(
  items: T[],
  measure: (item: T, index: number) => number,
): number {
  let total = 0;
  let correction = 0;
  items.forEach((item, index) => {
    const term = measure(item, index) - correction;
    const next = total + term;
    correction = next - total - term;
    total = next;
  });
  return total;
}
