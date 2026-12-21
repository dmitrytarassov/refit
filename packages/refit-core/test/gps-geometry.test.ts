import { describe, expect, test } from "bun:test";

import { makeRide, shiftPoint } from "./helpers/make-ride.js";

import { createProjection } from "../src/geo/create-projection.js";
import { degToSemicircles } from "../src/geo/semicircles.js";
import { cleanTrack } from "../src/pipeline/clean-track.js";
import { DEFAULT_PIPELINE } from "../src/pipeline/pipeline-defaults.js";
import { extractTrack } from "../src/track/extract-track.js";

describe("GPS coordinates", () => {
  test("keeps and smooths a short ride across the antimeridian", () => {
    const longitudes = [179.99988, 179.99996, -179.99996, -179.99988];
    const ride = longitudes.map((lon, i) => ({
      timestamp: new Date(i * 1000),
      positionLat: 0,
      positionLong: degToSemicircles(lon),
      speed: 9,
    }));
    const { verdicts, report } = cleanTrack(ride);
    expect(report.accepted).toBe(4);
    for (const [i, lon] of longitudes.entries()) {
      expect(verdicts.get(i)?.smoothed?.lonDeg).toBeCloseTo(lon, 4);
    }
  });

  test("measures a short route across the North Pole", () => {
    const projection = createProjection(89.9, 0);
    const { x, y } = projection.toLocal(89.9, -180);
    expect(Math.hypot(x, y)).toBeCloseTo((0.2 * Math.PI * 6371000) / 180, 6);
    const { latDeg, lonDeg } = projection.toGeo(x, y);
    expect(latDeg).toBeCloseTo(89.9, 8);
    expect(Math.abs(lonDeg)).toBeCloseTo(180, 8);
  });

  test("encodes the antimeridian without the FIT invalid value", () => {
    expect(degToSemicircles(180)).toBe(-(2 ** 31));
    expect(degToSemicircles(180 - 180 / 2 ** 31)).toBe(-(2 ** 31));
  });

  test("ignores unusable fixes before choosing the projection origin", () => {
    const ride = makeRide({ n: 8, speedMps: 8 });
    ride[0].timestamp = new Date(Number.NaN);
    ride[1].positionLat = degToSemicircles(91);
    ride[2].positionLong = 0x7fffffff;
    ride[5].positionLat = Number.NaN;
    const track = extractTrack(ride);
    expect(track?.points.map((p) => p.recordIndex)).toEqual([3, 4, 6, 7]);
    expect(track?.points[0]).toMatchObject({ t: 0, x: 0, y: 0 });
    const { verdicts, report } = cleanTrack(ride);
    expect(report.accepted).toBe(4);
    expect(verdicts.get(7)?.smoothed?.latDeg).toBeCloseTo(55, 2);
  });

  test("uses the regular speed when enhanced speed is invalid", () => {
    const ride = shiftPoint(makeRide({ n: 3, speedMps: 8 }), 1, 500);
    ride[1].enhancedSpeed = Number.NaN;
    const { verdicts } = cleanTrack(ride, {
      ...DEFAULT_PIPELINE,
      hampel: false,
      kalman: false,
    });
    expect(verdicts.get(1)?.rejectedBy).toBe("speed-gate");
    expect(verdicts.get(2)?.status).toBe("accepted");
  });
});
