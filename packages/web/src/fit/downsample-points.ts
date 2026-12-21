export function downsamplePoints<T>(points: T[], maxPoints = 2000): T[] {
  if (points.length <= maxPoints) {
    return points;
  }
  if (maxPoints === 1) {
    return [points[0]];
  }
  const out: T[] = [];
  for (let i = 0; i < maxPoints; i++) {
    out.push(points[Math.round((i * (points.length - 1)) / (maxPoints - 1))]);
  }
  return out;
}
