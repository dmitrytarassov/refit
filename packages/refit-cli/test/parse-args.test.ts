import { expect, test } from "bun:test";

import { parseArgs } from "../src/parse-args";

test("a missing mass cannot become 1 kg", () => {
  for (const flag of ["--bike-mass", "--rider-mass", "--gear-mass"]) {
    expect(() => parseArgs(["ride.fit", "--power", flag])).toThrow();
  }
});

test("zero gear is valid and does not change the default bike mass", () => {
  expect(
    parseArgs(["ride.fit", "--power", "--gear-mass", "0"]).power?.mass,
  ).toMatchObject({
    gearKg: 0,
    bikeKg: 8,
  });
  expect(() =>
    parseArgs(["ride.fit", "--power", "--bike-mass", "0"]),
  ).toThrow();
  expect(() =>
    parseArgs(["ride.fit", "--power", "--gear-mass", "-1"]),
  ).toThrow();
});
