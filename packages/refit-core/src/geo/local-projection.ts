/** The azimuthal equidistant projection preserves spherical distances from the origin. */
export interface LocalProjection {
  toLocal(latDeg: number, lonDeg: number): { x: number; y: number };
  toGeo(x: number, y: number): { latDeg: number; lonDeg: number };
}
