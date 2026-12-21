/** Keep both route layers in the world copy nearest the first accepted fix. */
export function unwrapRoute(
  points: Array<[number, number]>,
  originLon?: number,
): Array<[number, number]> {
  const route: Array<[number, number]> = [];
  for (const [lat, lon] of points) {
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon)) {
      continue;
    }
    const origin = originLon ?? route[0]?.[1] ?? lon;
    route.push([lat, lon + 360 * Math.round((origin - lon) / 360)]);
  }
  return route;
}
