import type { LocalProjection } from "./local-projection.js";

export function createProjection(
  refLatDeg: number,
  refLonDeg: number,
): LocalProjection {
  const EARTH_RADIUS_M = 6371000;
  const DEG_TO_RAD = Math.PI / 180;
  const sinRefLat = Math.sin(refLatDeg * DEG_TO_RAD);
  const cosRefLat = Math.cos(refLatDeg * DEG_TO_RAD);
  return {
    toLocal(latDeg, lonDeg) {
      const sinLat = Math.sin(latDeg * DEG_TO_RAD);
      const cosLat = Math.cos(latDeg * DEG_TO_RAD);
      const delta = (lonDeg - refLonDeg) * DEG_TO_RAD;
      const along = cosLat * Math.cos(delta);
      const east = cosLat * Math.sin(delta);
      const north = cosRefLat * sinLat - sinRefLat * along;
      const radial = sinRefLat * sinLat + cosRefLat * along;
      const tangent = Math.hypot(east, north);
      const arc = Math.atan2(tangent, radial);
      const scale = tangent === 0 ? 0 : (EARTH_RADIUS_M * arc) / tangent;
      return { x: east * scale, y: north * scale };
    },
    toGeo(x, y) {
      const distance = Math.hypot(x, y);
      if (distance === 0) {
        return { latDeg: refLatDeg, lonDeg: refLonDeg };
      }
      const arc = distance / EARTH_RADIUS_M;
      const scale = Math.sin(arc) / distance;
      const radial = Math.cos(arc);
      const east = x * scale;
      const north = y * scale;
      const along = cosRefLat * radial - sinRefLat * north;
      const vertical = sinRefLat * radial + cosRefLat * north;
      const lon = refLonDeg + Math.atan2(east, along) / DEG_TO_RAD;
      return {
        latDeg: Math.atan2(vertical, Math.hypot(along, east)) / DEG_TO_RAD,
        lonDeg: ((lon + 540) % 360) - 180,
      };
    },
  };
}
