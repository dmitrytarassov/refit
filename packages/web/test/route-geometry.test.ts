import { describe, expect, test } from "bun:test";

import { downsamplePoints } from "../src/fit/downsample-points";
import { unwrapRoute } from "../src/route/unwrap-route";
import { fitMapView } from "../src/share/fit-map-view";
import { projectLatLng } from "../src/share/project-lat-lng";

describe("route geometry", () => {
  test("keeps the first and last samples within the size limit", () => {
    const points = [0, 1, 2, 3, 4];
    expect(downsamplePoints(points, 3)).toEqual([0, 2, 4]);
    expect(downsamplePoints(points, 1)).toEqual([0]);
    expect(downsamplePoints(points, 0)).toEqual([]);
  });

  test("keeps the route local in both directions across the antimeridian", () => {
    const points: Array<[number, number]> = [
      [0, 179.99996],
      [0, -179.99996],
    ];
    for (const path of [points, [...points].reverse()]) {
      const route = unwrapRoute(path);
      expect(Math.abs(route[1][1] - route[0][1])).toBeCloseTo(0.00008, 8);
      expect(fitMapView(route, 512, 512, 16).zoom).toBe(18);
      const original = unwrapRoute([[0, 0], ...path], route[0][1]);
      expect(original.slice(1)).toEqual(route);
    }
    expect(points[1][1]).toBe(-179.99996);
  });

  test("keeps the Web Mercator viewport finite at either pole", () => {
    expect(projectLatLng(90, 0, 0)).toEqual({ x: 128, y: 0 });
    expect(projectLatLng(-90, 0, 0)).toEqual({ x: 128, y: 256 });
    expect(projectLatLng(0, 0, 0)).toEqual({ x: 128, y: 128 });
    for (const lat of [-90, 90]) {
      const view = fitMapView([[lat, 0]], 512, 512, 16);
      expect(Object.values(view).every(Number.isFinite)).toBe(true);
    }
  });
});
