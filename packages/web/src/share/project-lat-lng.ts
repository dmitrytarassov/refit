const TILE_SIZE = 256;

/** Web Mercator: degrees → world pixel coordinates at a (possibly fractional) zoom. */
export function projectLatLng(
  lat: number,
  lng: number,
  zoom: number,
): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const y = 0.5 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / (2 * Math.PI);
  return {
    x: ((lng + 180) / 360) * scale,
    y: Math.min(1, Math.max(0, y)) * scale,
  };
}
